from __future__ import annotations

import json
import re
import subprocess
import threading
from dataclasses import dataclass
from functools import lru_cache
from typing import Any

from .feedback import _extract_json_object, compact, load_prompt_rule, session_id_for_event
from .models import GitHubContext, Notification
from .parser import github_event_flags
from .policy import DEFAULT_BOT_LOGINS, IntentClassifier, Policy
from .subprocess_env import configured_node_bin, prepare_subprocess_env

ALLOWED_ACTIONS = {
    "reply_comment",
    "open_issue",
    "submit_review",
    "workflow_run_failed",
    "sync_after_merge",
    "archive_notification",
}
ALLOWED_WORK_INTENTS = {"review_only", "work_allowed"}
ALLOWED_WRITE_PERMISSIONS = {"none", "state_change_allowed"}
ALLOWED_COMPLEXITIES = {"mechanical", "substantive"}
INTENT_CLASSIFIER_PROMPT = load_prompt_rule("intent_classifier.md")
COMMENT_TARGET_KINDS = {"issue_comment", "review_comment", "commit_comment", "review"}
INTENT_CLASSIFIER_CONCURRENCY = 2
INTENT_CLASSIFIER_ATTEMPTS = 2
_INTENT_CLASSIFIER_SEMAPHORE = threading.BoundedSemaphore(INTENT_CLASSIFIER_CONCURRENCY)
GITHUB_EMAIL_FOOTER_RE = re.compile(
    r"(?:\n\s*--\s*)?\n\s*Reply to this email directly or view it on GitHub:.*$",
    re.IGNORECASE | re.DOTALL,
)
GITHUB_REASON_FOOTER_RE = re.compile(
    r"\n\s*You are receiving this because\b.*$",
    re.IGNORECASE | re.DOTALL,
)


@dataclass(frozen=True)
class ParserResult:
    action: str
    work_intent: str


@dataclass(frozen=True)
class IntentClassification:
    action: str
    work_intent: str
    confidence: float
    reason: str
    applied: bool
    addressed_to_agent: bool = False
    write_permission: str = "none"
    scope: str = ""
    main_request: str = ""
    subordinate_reason: str = ""
    complexity: str = "substantive"

    def to_metadata(self) -> dict[str, object]:
        metadata: dict[str, object] = {
            "action": self.action,
            "work_intent": self.work_intent,
            "confidence": self.confidence,
            "reason": self.reason,
            "applied": self.applied,
            "addressed_to_agent": self.addressed_to_agent,
            "write_permission": self.write_permission,
            "complexity": self.complexity,
        }
        if self.scope:
            metadata["scope"] = self.scope
        if self.main_request:
            metadata["main_request"] = self.main_request
        if self.subordinate_reason:
            metadata["subordinate_reason"] = self.subordinate_reason
        return metadata


def _text_from_model_run_json(raw: str) -> str:
    data = json.loads(raw)
    if isinstance(data, str):
        return data
    if not isinstance(data, dict):
        return raw
    candidates = [
        data.get("text"),
        data.get("output_text"),
        data.get("output"),
        data.get("content"),
        data.get("message"),
        data.get("response"),
    ]
    outputs = data.get("outputs")
    if isinstance(outputs, list):
        for output in outputs:
            if isinstance(output, dict):
                candidates.append(output.get("text"))
                candidates.append(output.get("content"))
    result = data.get("result")
    if isinstance(result, dict):
        candidates.extend(
            [
                result.get("text"),
                result.get("output_text"),
                result.get("output"),
                result.get("content"),
                result.get("message"),
                result.get("response"),
            ]
        )
        outputs = result.get("outputs")
        if isinstance(outputs, list):
            for output in outputs:
                if isinstance(output, dict):
                    candidates.append(output.get("text"))
                    candidates.append(output.get("content"))
        payloads = result.get("payloads")
        if isinstance(payloads, list):
            for payload in payloads:
                if isinstance(payload, dict):
                    candidates.append(payload.get("text"))
                    candidates.append(payload.get("content"))
    for candidate in candidates:
        if isinstance(candidate, str) and candidate.strip():
            return candidate
    return raw


@lru_cache(maxsize=8)
def assert_openclaw_model_run_supported(
    openclaw_bin: str,
    node_bin: str | None = None,
) -> None:
    env = prepare_subprocess_env(openclaw_bin, node_bin)
    try:
        proc = subprocess.run(
            [openclaw_bin, "infer", "model", "run", "--help"],
            check=False,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=10,
            env=env,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        detail = compact(str(exc), 300)
        raise RuntimeError(
            f"OpenClaw CLI does not support required tool-less model run contract: {detail}"
        )

    output = proc.stdout + proc.stderr
    required = (
        "Usage: openclaw infer model run",
        "--prompt",
        "--json",
        "--model",
        "--thinking",
    )
    if proc.returncode != 0 or not all(token in output for token in required):
        detail = compact(output.strip() or f"openclaw exited {proc.returncode}", 300)
        raise RuntimeError(
            f"OpenClaw CLI does not support required tool-less model run contract: {detail}"
        )


def should_classify_with_llm(
    n: Notification,
    ctx: GitHubContext,
    parser_result: ParserResult,
    policy: Policy,
) -> bool:
    cfg = policy.intent_classifier
    if not cfg.enabled:
        return False
    if ctx.target_kind not in COMMENT_TARGET_KINDS:
        return False
    if not policy.trusted_source(n, ctx):
        return False
    flags = github_event_flags(n.subject, n.body, policy.bot_logins)
    if cfg.only_when_parser_defaulted and not (
        parser_result.action == "reply_comment" and parser_result.work_intent == "review_only"
        or flags["bot_mentioned"]
    ):
        return False
    return True


def agent_identity(policy: Policy | None, agent: str | None = None) -> dict[str, object]:
    logins = sorted((policy.bot_logins if policy else set(DEFAULT_BOT_LOGINS)) or set())
    return {
        "github_logins": logins,
        "aliases": logins,
        "openclaw_agent": agent or "",
    }


def strip_github_email_footer(body: str) -> str:
    """Remove delivery metadata that is not part of the human request."""
    clean = GITHUB_EMAIL_FOOTER_RE.sub("", body or "")
    clean = GITHUB_REASON_FOOTER_RE.sub("", clean)
    return clean.rstrip()


def build_intent_prompt(
    n: Notification,
    ctx: GitHubContext,
    parser_result: ParserResult,
    prompt_template: str | None = None,
    *,
    policy: Policy | None = None,
    agent: str | None = None,
) -> str:
    event = {
        "subject": n.subject,
        "body": compact(strip_github_email_footer(n.body), 2400),
        "from_addr": n.from_addr,
        "message_id": n.message_id,
        "agent_identity": agent_identity(policy, agent),
        "github_context": json.loads(ctx.to_json()),
        "parser_result": {
            "action": parser_result.action,
            "work_intent": parser_result.work_intent,
        },
    }
    template = prompt_template or INTENT_CLASSIFIER_PROMPT
    return template.replace("{event_json}", json.dumps(event, ensure_ascii=False, sort_keys=True))


def _as_bool(value: Any) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        return value.strip().lower() in {"1", "true", "yes"}
    return bool(value)


def normalize_result(result: dict[str, Any], min_confidence: float) -> IntentClassification:
    action = str(result.get("action") or "").strip().lower()
    work_intent = str(result.get("work_intent") or result.get("intent") or "").strip().lower()
    addressed_to_agent = _as_bool(result.get("addressed_to_agent"))
    write_permission = str(result.get("write_permission") or "none").strip().lower()
    if write_permission not in ALLOWED_WRITE_PERMISSIONS:
        write_permission = "none"
    if not addressed_to_agent:
        action = "archive_notification"
        work_intent = "review_only"
        write_permission = "none"
    elif work_intent == "work_allowed" and write_permission != "state_change_allowed":
        work_intent = "review_only"
    confidence = float(result.get("confidence") or 0)
    confidence = min(1.0, max(0.0, confidence))
    scope = compact(str(result.get("scope") or ""), 500)
    main_request = compact(str(result.get("main_request") or ""), 500)
    subordinate_reason = compact(str(result.get("subordinate_reason") or ""), 500)
    complexity = str(result.get("complexity") or "substantive").strip().lower()
    if complexity not in ALLOWED_COMPLEXITIES:
        complexity = "substantive"
    reason = compact(str(result.get("reason") or ""), 500)
    applied = action in ALLOWED_ACTIONS and work_intent in ALLOWED_WORK_INTENTS and confidence >= min_confidence
    return IntentClassification(
        action=action,
        work_intent=work_intent,
        confidence=confidence,
        reason=reason,
        applied=applied,
        addressed_to_agent=addressed_to_agent,
        write_permission=write_permission,
        scope=scope,
        main_request=main_request,
        subordinate_reason=subordinate_reason,
        complexity=complexity,
    )


def intent_session_event_id(n: Notification, ctx: GitHubContext) -> str:
    event = {
        "message_id": n.message_id,
        "work_key": ctx.work_key,
        "repo": ctx.repo,
        "issue_number": ctx.issue_number,
        "comment_id": ctx.comment_id,
        "review_id": ctx.review_id,
        "review_comment_id": ctx.review_comment_id,
        "commit_comment_id": ctx.commit_comment_id,
        "commit_sha": ctx.commit_sha,
        "target_kind": ctx.target_kind,
        "workflow_run_id": ctx.workflow_run_id,
    }
    return json.dumps(event, ensure_ascii=False, sort_keys=True)


def intent_session_id(base_session_id: str, n: Notification, ctx: GitHubContext, agent: str | None = None) -> str:
    return session_id_for_event(base_session_id, agent, intent_session_event_id(n, ctx))


def classify_notification_with_llm(
    n: Notification,
    ctx: GitHubContext,
    parser_result: ParserResult,
    cfg: IntentClassifier,
    *,
    policy: Policy | None = None,
    agent: str | None = None,
    prompt_template: str | None = None,
) -> IntentClassification:
    node_bin = configured_node_bin(cfg.node_bin)
    assert_openclaw_model_run_supported(cfg.openclaw_bin, node_bin)
    prompt = build_intent_prompt(n, ctx, parser_result, prompt_template, policy=policy, agent=agent)
    # Gateway raw inference stays tool-less without requiring offline state ownership.
    cmd = [
        cfg.openclaw_bin,
        "infer",
        "model",
        "run",
        "--json",
        "--prompt",
        prompt,
        "--thinking",
        cfg.thinking,
    ]
    if cfg.model:
        cmd.extend(["--model", cfg.model])
    env = prepare_subprocess_env(cfg.openclaw_bin, node_bin)
    errors: list[str] = []
    with _INTENT_CLASSIFIER_SEMAPHORE:
        for attempt in range(1, INTENT_CLASSIFIER_ATTEMPTS + 1):
            try:
                proc = subprocess.run(
                    cmd,
                    check=False,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                    timeout=cfg.timeout + 30,
                    env=env,
                )
            except subprocess.TimeoutExpired as exc:
                # TimeoutExpired.__str__ contains the complete command and prompt, so
                # metadata truncation hides the useful part of the failure.
                detail = exc.stderr or exc.stdout or ""
                if isinstance(detail, bytes):
                    detail = detail.decode(errors="replace")
                suffix = f": {compact(detail, 300)}" if detail.strip() else ""
                errors.append(f"attempt {attempt}: timed out after {cfg.timeout + 30}s{suffix}")
                continue
            if proc.returncode != 0:
                errors.append(
                    f"attempt {attempt}: "
                    + compact(proc.stderr.strip() or proc.stdout.strip() or f"openclaw exited {proc.returncode}", 300)
                )
                continue
            try:
                text = _text_from_model_run_json(proc.stdout)
                return normalize_result(_extract_json_object(text), cfg.min_confidence)
            except Exception as exc:
                errors.append(f"attempt {attempt}: {compact(str(exc), 300)}")
    raise RuntimeError("intent classifier failed after retries: " + " | ".join(errors))
