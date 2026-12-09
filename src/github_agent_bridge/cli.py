from __future__ import annotations

import argparse
import email
import json
import mailbox
import os
import re
import shlex
import sqlite3
import subprocess
import sys
from pathlib import Path

from . import feedback
from .actors import backfill_trigger_actors
from .autoupdate import (
    DEFAULT_BACKUP_DIR,
    apply_update_plan,
    complete_pending_reload,
    plan_update,
    record_update_plan,
)
from .cancellation import cancel_running_job
from .dashboard_data import DashboardQueries, JobListFilters
from .dispatch import FEEDBACK_LEARNING_RULES, GitHubClient, OpenClawDispatcher, RunMode, prompt_rule
from .executor import ExecutorConfig, ExecutorPool
from .models import Notification, utc_now
from .monitor import (
    DEFAULT_DATABASE_FREE_WARN_BYTES,
    DEFAULT_DATABASE_FREE_WARN_PERCENT,
    MonitorThresholds,
    monitor,
    report_json,
)
from .mcp import authenticate_token, create_token, list_tokens, revoke_token, serve_stdio
from .observability import DEFAULT_PROCESS_SAMPLE_RETENTION_SECONDS, configure_sentry
from .parser import decode_header_value, extract_body_text, is_github_notification_message, parse_auth_results
from .persistence import (
    Database,
    active_job_counts,
    backup_sqlite_database,
    restore_sqlite_database,
)
from .policy import Policy, validate_policy_file
from .queue import JobQueue
from .reader import ImapConfig, ImapReader, imap_mailbox_arg
from .sql.migrations import migration_history
from .webhook_audit import WebhookAuditError, audit_organization_webhook, gh_api

DEFAULT_DB = os.path.expanduser("~/.local/state/github-agent-bridge/bridge.sqlite3")
DEFAULT_POLICY = os.path.expanduser("~/.config/github-agent-bridge/policy.json")


def load_policy(path: str | None) -> Policy:
    p = path or DEFAULT_POLICY
    return Policy.from_file(p) if Path(p).exists() else Policy()


def msg_to_notification(msg, uid: int | None = None) -> Notification | None:
    from_addr = decode_header_value(msg.get("From", ""))
    if not is_github_notification_message(msg, from_addr):
        return None
    return Notification(
        uid=uid,
        message_id=decode_header_value(msg.get("Message-ID", "")),
        subject=decode_header_value(msg.get("Subject", "")),
        from_addr=from_addr,
        body=extract_body_text(msg),
        auth=parse_auth_results(msg),
    )


def _run_gh_json(args: list[str], gh_bin: str = "gh") -> dict:
    proc = subprocess.run([gh_bin, *args], check=False, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if proc.returncode != 0:
        raise SystemExit(f"gh failed ({proc.returncode}): {proc.stderr.strip() or proc.stdout.strip()}")
    return json.loads(proc.stdout)


def _parse_github_comment_url(url: str) -> tuple[str, int, int]:
    match = re.search(r"github\.com/([^/]+/[^/]+)/(?:issues|pull)/(\d+)#issuecomment-(\d+)", url)
    if not match:
        raise SystemExit("expected a GitHub issue/PR issue-comment URL like https://github.com/owner/repo/pull/123#issuecomment-456")
    return match.group(1).lower(), int(match.group(2)), int(match.group(3))


def notification_from_comment_url(url: str, gh_bin: str = "gh", message_id_prefix: str = "manual") -> Notification:
    repo, issue_number, comment_id = _parse_github_comment_url(url)
    comment = _run_gh_json(["api", f"repos/{repo}/issues/comments/{comment_id}"], gh_bin)
    issue = _run_gh_json(["api", f"repos/{repo}/issues/{issue_number}"], gh_bin)
    html_url = comment.get("html_url") or url
    body = f"{comment.get('body') or ''}\n\n{html_url}\n"
    subject_kind = "PR" if "pull_request" in issue else "Issue"
    subject = f"Re: [{repo}] {issue.get('title') or subject_kind} ({subject_kind} #{issue_number})"
    user = comment.get("user") if isinstance(comment.get("user"), dict) else {}
    source_received_at = str(comment.get("created_at") or utc_now())
    return Notification(
        uid=None,
        message_id=f"<{message_id_prefix}/{repo}/issues/{issue_number}/c{comment_id}@github.com>",
        subject=subject,
        from_addr=f"{user.get('login') or 'GitHub'} <notifications@github.com>",
        body=body,
        received_at=source_received_at,
        source_received_at=source_received_at,
        auth={"spf": True, "dkim": True, "dmarc": True},
    )


def cmd_init_db(args: argparse.Namespace) -> int:
    JobQueue(args.db)
    print(f"initialized {args.db}")
    return 0


def cmd_migrate_db(args: argparse.Namespace) -> int:
    db_path = Path(args.db).expanduser()
    backup: dict | None = None
    if db_path.exists():
        counts = active_job_counts(Database(db_path))
        active_total = sum(counts.values())
        if active_total:
            print(
                "migration blocked: active jobs must be resolved first "
                + json.dumps(counts, sort_keys=True),
                file=sys.stderr,
            )
            return 2
        backup = backup_sqlite_database(
            db_path,
            Path(args.backup_dir).expanduser(),
        )
    try:
        queue = JobQueue(db_path, migrate=True)
    except Exception as exc:
        rollback_error = ""
        if backup is not None:
            try:
                restore_sqlite_database(db_path, backup["path"])
            except sqlite3.Error as restore_exc:
                rollback_error = f"; rollback failed: {restore_exc}"
        print(f"migration failed: {exc}{rollback_error}", file=sys.stderr)
        return 1
    with queue.connect() as con:
        migrations = migration_history(con)
    print(
        json.dumps(
            {
                "database": str(queue.path),
                "backup": backup,
                "migrations": migrations,
            },
            ensure_ascii=False,
        )
    )
    return 0


def cmd_validate_policy(args: argparse.Namespace) -> int:
    try:
        validate_policy_file(args.policy)
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        print(f"invalid policy: {exc}", file=sys.stderr)
        return 1
    print(f"valid policy: {Path(args.policy).expanduser()}")
    return 0


def cmd_enqueue_json(args: argparse.Namespace) -> int:
    q = JobQueue(args.db); policy = load_policy(args.policy)
    data = json.loads(Path(args.file).read_text(encoding="utf-8")) if args.file != "-" else json.load(__import__("sys").stdin)
    n = Notification(**data)
    job, state = q.enqueue(n, policy)
    print(json.dumps({"state": state, "job_id": job.id if job else None, "work_key": job.work_key if job else None, "trigger_actor": job.trigger_actor if job else None, "trigger_actor_avatar_url": job.trigger_actor_avatar_url if job else None}, ensure_ascii=False))
    return 0


def cmd_enqueue_comment_url(args: argparse.Namespace) -> int:
    q = JobQueue(args.db); policy = load_policy(args.policy)
    n = notification_from_comment_url(args.url, args.gh_bin, args.message_id_prefix)
    job, state = q.enqueue(n, policy)
    print(json.dumps({
        "state": state,
        "job_id": job.id if job else None,
        "work_key": job.work_key if job else None,
        "trigger_actor": job.trigger_actor if job else None,
        "trigger_actor_avatar_url": job.trigger_actor_avatar_url if job else None,
        "message_id": n.message_id,
        "subject": n.subject,
    }, ensure_ascii=False))
    return 0


def cmd_replay(args: argparse.Namespace) -> int:
    q = JobQueue(args.db); policy = load_policy(args.policy)
    path = Path(args.path)
    count = 0; skipped = 0
    messages = []
    if path.is_dir():
        messages = [email.message_from_bytes(p.read_bytes()) for p in sorted(path.iterdir()) if p.is_file()]
    elif args.format == "mbox":
        messages = list(mailbox.mbox(path))
    else:
        messages = [email.message_from_bytes(path.read_bytes())]
    for idx, msg in enumerate(messages, 1):
        n = msg_to_notification(msg, uid=args.uid_base + idx if args.uid_base is not None else None)
        if not n:
            skipped += 1; continue
        job, state = q.enqueue(n, policy)
        count += 1
        if args.verbose:
            print(json.dumps({"state": state, "job_id": job.id if job else None, "work_key": job.work_key if job else None, "trigger_actor": job.trigger_actor if job else None, "trigger_actor_avatar_url": job.trigger_actor_avatar_url if job else None, "subject": n.subject}, ensure_ascii=False))
    print(json.dumps({"github_messages": count, "skipped": skipped, "mode": "replay-no-side-effects"}, ensure_ascii=False))
    return 0


def cmd_read_imap_once(args: argparse.Namespace) -> int:
    q = JobQueue(args.db); policy = load_policy(args.policy)
    cfg = ImapConfig(args.imap_host, args.imap_port, args.email, args.password, imap_mailbox_arg(args.mailbox))
    count = ImapReader(cfg, q, policy, mark_seen=args.mark_seen).fetch_once()
    print(json.dumps({"enqueued_or_seen": count, "mark_seen": args.mark_seen}, ensure_ascii=False))
    return 0


def cmd_run(args: argparse.Namespace) -> int:
    q = JobQueue(args.db); policy = load_policy(args.policy)
    mode = RunMode(args.mode)
    work_intents = parse_work_intents(args.work_intent)
    dispatcher = OpenClawDispatcher(
        args.openclaw_bin,
        args.node_bin,
        args.channel,
        args.to,
        args.timeout,
        mode=mode,
        review_timeout_seconds=args.review_timeout,
        work_timeout_seconds=args.work_timeout,
        cli_grace_seconds=args.cli_grace,
        feedback_db_path=args.db,
    )
    pool = ExecutorPool(
        q,
        policy,
        dispatcher,
        GitHubClient(args.gh_bin, mode=mode),
        ExecutorConfig(
            workers=args.workers,
            idle_sleep_seconds=args.idle_sleep,
            run_once=args.once,
            work_intents=work_intents,
        ),
    )
    pool.run()
    return 0


def parse_work_intents(values: list[str] | None) -> frozenset[str] | None:
    if not values:
        return None
    allowed = {"review_only", "work_allowed"}
    selected: set[str] = set()
    for raw_value in values:
        for raw_part in raw_value.split(","):
            part = raw_part.strip().lower()
            if not part or part == "all":
                continue
            if part not in allowed:
                raise SystemExit(f"unknown work intent {part!r}; allowed values: all, review_only, work_allowed")
            selected.add(part)
    return frozenset(selected) if selected else None


def job_dict(job):
    if isinstance(job, dict):
        return {
            "id": job["id"],
            "work_key": job["work_key"],
            "status": job["status"],
            "action": job["action"],
            "intent": job["intent"],
            "attempts": job["attempts"],
            "coalesced": job["coalesced_count"],
            "trigger_actor": job.get("trigger_actor"),
            "trigger_actor_avatar_url": job.get("trigger_actor_avatar_url"),
            "updated_at": job["updated_at"],
            "error": job["last_error"],
        }
    return {"id": job.id, "work_key": job.work_key, "status": job.status, "action": job.action, "intent": job.work_intent, "attempts": job.attempts, "coalesced": job.coalesced_count, "trigger_actor": job.trigger_actor, "trigger_actor_avatar_url": job.trigger_actor_avatar_url, "updated_at": job.updated_at, "error": job.last_error}


def cmd_status(args: argparse.Namespace) -> int:
    metrics = DashboardQueries(args.db).status()
    print(json.dumps({
        "stats": metrics.get("counts", {}),
        "oldest_pending_age_seconds": metrics.get("oldest_pending_age_seconds"),
        "executor_pause": metrics.get("executor_pause", {"paused": False}),
        "executor_capacity": {
            "desired": metrics.get("executor_worker_count", 0),
            "live": metrics.get("executor_worker_live_count", 0),
            "busy": metrics.get("executor_worker_busy_count", 0),
            "draining": metrics.get("executor_worker_draining_count", 0),
        },
    }, ensure_ascii=False, indent=2))
    return 0


def cmd_pause_executor(args: argparse.Namespace) -> int:
    queue = JobQueue(args.db)
    queue.pause_executor(args.reason or "")
    print(json.dumps({"executor_pause": queue.executor_pause_state()}, ensure_ascii=False))
    return 0


def cmd_resume_executor(args: argparse.Namespace) -> int:
    queue = JobQueue(args.db)
    queue.resume_executor()
    print(json.dumps({"executor_pause": queue.executor_pause_state()}, ensure_ascii=False))
    return 0


def cmd_resize_executor(args: argparse.Namespace) -> int:
    queue = JobQueue(args.db)
    desired = queue.resize_executor(args.workers)
    metrics = DashboardQueries(args.db).status()
    print(json.dumps({
        "executor_capacity": {
            "desired": desired,
            "live": metrics.get("executor_worker_live_count", 0),
            "busy": metrics.get("executor_worker_busy_count", 0),
            "draining": metrics.get("executor_worker_draining_count", 0),
        }
    }, ensure_ascii=False))
    return 0


def cmd_jobs(args: argparse.Namespace) -> int:
    rows = DashboardQueries(args.db).list_jobs(
        JobListFilters(status=args.status),
        limit=args.limit,
    )
    print(json.dumps([job_dict(j) for j in rows], ensure_ascii=False, indent=2))
    return 0


def cmd_retry(args: argparse.Namespace) -> int:
    ok = JobQueue(args.db).retry(args.job_id)
    print(json.dumps({"job_id": args.job_id, "requeued": ok}, ensure_ascii=False))
    return 0 if ok else 1


def cmd_dismiss(args: argparse.Namespace) -> int:
    ok = JobQueue(args.db).dismiss(args.job_id, args.reason)
    print(json.dumps({"job_id": args.job_id, "dismissed": ok}, ensure_ascii=False))
    return 0 if ok else 1


def cmd_cancel(args: argparse.Namespace) -> int:
    result = cancel_running_job(
        JobQueue(args.db),
        args.job_id,
        actor=args.actor,
        reason=args.reason,
        github=GitHubClient(args.gh_bin, mode=RunMode.SHADOW if args.no_github_comment else RunMode.LIVE),
        signal_grace_seconds=args.signal_grace,
    )
    print(json.dumps({
        "job_id": args.job_id,
        "cancelled": result.cancelled,
        "signalled": result.signalled,
        "followup_url": result.followup_url,
        "detail": result.detail,
    }, ensure_ascii=False))
    return 0 if result.cancelled else 1


def cmd_unlock_stale(args: argparse.Namespace) -> int:
    n = JobQueue(args.db).unlock_stale(args.older_than, job_ids=args.job_id)
    print(json.dumps({"unlocked": n}, ensure_ascii=False))
    return 0


def cmd_block_running(args: argparse.Namespace) -> int:
    blocked = JobQueue(args.db).block_running(
        "orphaned running job reconciled by monitor",
        args.reason,
        job_ids=args.job_id,
        older_than_seconds=args.older_than,
    )
    print(json.dumps({"blocked": blocked, "count": len(blocked)}, ensure_ascii=False))
    return 0


def cmd_backfill_trigger_actors(args: argparse.Namespace) -> int:
    result = backfill_trigger_actors(args.db, gh_bin=args.gh_bin, limit=args.limit, dry_run=args.dry_run)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


def cmd_monitor(args: argparse.Namespace) -> int:
    thresholds = MonitorThresholds(
        pending_warn_seconds=args.pending_warn_seconds,
        review_running_warn_seconds=args.review_running_warn_seconds,
        work_running_warn_seconds=args.work_running_warn_seconds,
        progress_warn_seconds=args.progress_warn_seconds,
        database_free_warn_bytes=args.database_free_warn_bytes,
        database_free_warn_percent=args.database_free_warn_percent,
        slo_window=args.slo_window,
        slo_min_samples=args.slo_min_samples,
        slo_breach_observations=args.slo_breach_observations,
        slo_recovery_observations=args.slo_recovery_observations,
        slo_recovery_ratio=args.slo_recovery_ratio,
        slo_queued_to_claimed_p90_seconds=args.slo_queue_to_claim_p90_seconds,
        slo_claimed_to_first_output_p90_seconds=args.slo_claim_to_first_output_p90_seconds,
        slo_claimed_to_done_p90_seconds=args.slo_claim_to_done_p90_seconds,
        slo_blocked_rate_percent=args.slo_blocked_rate_percent,
        slo_retry_rate_percent=args.slo_retry_rate_percent,
    )
    report = monitor(
        args.db,
        executor_unit=args.executor_unit,
        reader_timer_unit=args.reader_timer_unit,
        reader_service_unit=args.reader_service_unit,
        thresholds=thresholds,
        check_systemd=not args.no_systemd,
        persist_observability=not args.no_persist_observability,
        process_sample_retention_seconds=args.process_sample_retention_seconds,
    )
    print(report_json(report) if args.json else report.text())
    return 0 if report.ok else 2


def cmd_audit_webhook(args: argparse.Namespace) -> int:
    try:
        report = audit_organization_webhook(
            args.owner,
            args.endpoint,
            max_delivery_age_seconds=args.max_delivery_age_seconds,
            failure_threshold=args.failure_threshold,
            api=lambda path: gh_api(path, gh_bin=args.gh_bin),
        )
    except (ValueError, WebhookAuditError) as exc:
        print(f"webhook audit failed: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(report.to_dict(), indent=2) if args.json else report.text())
    return 0 if report.ok else 2


def cmd_update(args: argparse.Namespace) -> int:
    if args.complete_pending:
        completion = complete_pending_reload(
            args.db,
            systemctl_bin=args.systemctl_bin,
        )
        print(json.dumps({"completion": completion}, ensure_ascii=False, indent=2 if args.json else None))
        return 0 if completion.get("completed") else 2

    plan = plan_update(
        args.db,
        repo=args.repo,
        repo_dir=args.repo_dir,
        target_tag=args.target_tag,
        gh_bin=args.gh_bin,
        systemd_units={
            "executor": args.executor_unit,
            "dashboard": args.dashboard_unit,
            "reader": args.reader_timer_unit,
            "monitor": args.monitor_timer_unit,
            "feedback": args.feedback_timer_unit,
        },
    )
    payload = {"plan": plan}
    if args.apply:
        install_command = shlex.split(args.install_command) if args.install_command else None
        payload["execution"] = apply_update_plan(
            plan,
            db=args.db,
            repo=args.repo,
            backup_dir=args.backup_dir,
            install_command=install_command,
            systemctl_bin=args.systemctl_bin,
            run_install=not args.skip_install,
            run_migrations=not args.skip_migrations,
            run_systemd=not args.skip_systemd_actions,
            run_postchecks=not args.skip_postchecks,
            policy_path=args.policy,
            openclaw_bin=args.openclaw_bin,
        )
    if args.record:
        payload["state"] = record_update_plan(args.db, plan)
    print(json.dumps(payload, ensure_ascii=False, indent=2 if args.json else None))
    execution = payload.get("execution")
    if isinstance(execution, dict) and (execution.get("blocked") or not execution.get("applied")):
        return 2
    return 0


def cmd_feedback_rules(args: argparse.Namespace) -> int:
    print(json.dumps({"rules": feedback.list_rules(args.db, args.scope, args.min_confidence)}, ensure_ascii=False, indent=2))
    return 0


def cmd_rules(args: argparse.Namespace) -> int:
    policy = load_policy(args.policy)
    min_confidence = args.min_confidence if args.min_confidence is not None else policy.feedback_learning.min_confidence
    rules = feedback.list_applicable_rules(args.db, repo=args.repo, min_confidence=min_confidence)
    context = feedback.format_rules_context(args.repo, min_confidence, rules)
    template = prompt_rule("feedback_learning", FEEDBACK_LEARNING_RULES, policy)
    print(template.format(repo=args.repo.strip().lower(), min_confidence=min_confidence, rules=context), end="")
    return 0


def cmd_feedback_events(args: argparse.Namespace) -> int:
    print(json.dumps({"events": feedback.list_events(args.db, args.scope, args.limit)}, ensure_ascii=False, indent=2))
    return 0


def cmd_feedback_rule_add(args: argparse.Namespace) -> int:
    rule = feedback.add_rule(args.db, args.scope, args.type, args.rule, args.confidence, args.source_event)
    reacted = 0
    if not args.no_react:
        for event_id in args.source_event:
            if feedback.react_to_feedback_event(args.db, event_id, gh_bin=args.gh_bin):
                reacted += 1
    print(json.dumps({"rule": rule, "reacted": reacted}, ensure_ascii=False, indent=2))
    return 0


def cmd_feedback_learn(args: argparse.Namespace) -> int:
    policy = load_policy(args.policy)
    if not policy.feedback_learning.enabled:
        print(json.dumps({"processed": 0, "disabled": True}, ensure_ascii=False, indent=2))
        return 0
    classifier_override = policy.prompt_overrides.rule_path("feedback_classifier")
    result = feedback.learn_from_events(
        args.db,
        openclaw_bin=args.openclaw_bin,
        gh_bin=args.gh_bin,
        policy=policy,
        model=args.model or policy.feedback_learning.model,
        thinking=args.thinking or policy.feedback_learning.thinking,
        session_id=args.session_id or policy.feedback_learning.session_id,
        limit=args.limit or policy.feedback_learning.max_events_per_run,
        auto_approve_confidence=args.auto_approve_confidence if args.auto_approve_confidence is not None else policy.feedback_learning.auto_approve_confidence,
        timeout=args.timeout,
        prompt_template=feedback.load_prompt_override(classifier_override) if classifier_override else None,
        fallback_to_default_model=policy.feedback_learning.fallback_to_default_model,
    )
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 1 if "storage_error" in result else 0


def cmd_feedback_proposals(args: argparse.Namespace) -> int:
    print(json.dumps({"proposals": feedback.list_proposals(args.db, args.status, args.limit)}, ensure_ascii=False, indent=2))
    return 0


def cmd_mcp_token_create(args: argparse.Namespace) -> int:
    JobQueue(args.db)
    payload = create_token(args.db, args.name, expires_at=args.expires_at, user_login=args.user, created_by=args.created_by)
    print(json.dumps(payload, ensure_ascii=False, indent=2))
    return 0


def cmd_mcp_tokens(args: argparse.Namespace) -> int:
    JobQueue(args.db)
    print(json.dumps({"tokens": list_tokens(args.db, include_revoked=args.include_revoked, user_login=args.user)}, ensure_ascii=False, indent=2))
    return 0


def cmd_mcp_token_revoke(args: argparse.Namespace) -> int:
    JobQueue(args.db)
    revoked = revoke_token(args.db, args.token_id)
    print(json.dumps({"token_id": args.token_id, "revoked": revoked}, ensure_ascii=False))
    return 0 if revoked else 1


def cmd_mcp_serve(args: argparse.Namespace) -> int:
    JobQueue(args.db)
    token = args.token or os.getenv("GITHUB_AGENT_BRIDGE_MCP_TOKEN", "")
    if not authenticate_token(args.db, token):
        print("invalid MCP token", file=sys.stderr)
        return 2
    return serve_stdio(args.db)


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog=Path(sys.argv[0]).name)
    p.add_argument("--db", default=DEFAULT_DB)
    p.add_argument("--policy", default=None)
    sub = p.add_subparsers(required=True)
    s = sub.add_parser("init-db"); s.set_defaults(func=cmd_init_db)
    s = sub.add_parser("migrate-db", help="back up the database and apply pending versioned SQLite migrations")
    s.add_argument(
        "--backup-dir",
        default=os.getenv("GITHUB_AGENT_BRIDGE_AUTOUPDATE_BACKUP_DIR", str(DEFAULT_BACKUP_DIR)),
        help="directory for the required pre-migration SQLite backup",
    )
    s.set_defaults(func=cmd_migrate_db)
    s = sub.add_parser("validate-policy", help="validate a policy file against the published schema")
    s.add_argument("--policy", required=True)
    s.set_defaults(func=cmd_validate_policy)
    s = sub.add_parser("enqueue-json"); s.add_argument("file"); s.set_defaults(func=cmd_enqueue_json)
    s = sub.add_parser("enqueue-comment-url", help="fetch a GitHub issue/PR comment URL and enqueue it as a trusted notification")
    s.add_argument("url")
    s.add_argument("--gh-bin", default="gh")
    s.add_argument("--message-id-prefix", default="manual")
    s.set_defaults(func=cmd_enqueue_comment_url)
    s = sub.add_parser("replay"); s.add_argument("path"); s.add_argument("--format", choices=["eml", "mbox"], default="eml"); s.add_argument("--uid-base", type=int); s.add_argument("--verbose", action="store_true"); s.set_defaults(func=cmd_replay)
    s = sub.add_parser("read-imap-once")
    s.add_argument("--imap-host", default=os.getenv("GITHUB_AGENT_BRIDGE_IMAP_HOST", "imap.gmail.com"))
    s.add_argument("--imap-port", type=int, default=int(os.getenv("GITHUB_AGENT_BRIDGE_IMAP_PORT", "993")))
    s.add_argument("--email", default=os.getenv("GITHUB_AGENT_BRIDGE_EMAIL", ""))
    s.add_argument("--password", default=os.getenv("GITHUB_AGENT_BRIDGE_PASSWORD", ""))
    s.add_argument("--mailbox", default=os.getenv("GITHUB_AGENT_BRIDGE_MAILBOX", "INBOX")); s.add_argument("--mark-seen", action="store_true", help="mark GitHub notifications as seen; leave off for shadow mode")
    s.set_defaults(func=cmd_read_imap_once)
    s = sub.add_parser("run")
    s.add_argument("--mode", choices=[m.value for m in RunMode], default=RunMode.SHADOW.value)
    s.add_argument("--workers", type=int, default=4); s.add_argument("--once", action="store_true")
    s.add_argument("--idle-sleep", type=float, default=1.0)
    s.add_argument("--timeout", type=int, default=3600, help="fallback OpenClaw agent timeout in seconds")
    s.add_argument("--review-timeout", type=int, default=900, help="OpenClaw agent timeout for review_only jobs")
    s.add_argument("--work-timeout", type=int, default=3600, help="OpenClaw agent timeout for work_allowed jobs")
    s.add_argument("--work-intent", action="append", help="limit this executor to work intents: all, review_only, work_allowed; repeat or comma-separate")
    s.add_argument("--cli-grace", type=int, default=60, help="extra seconds the bridge waits for openclaw CLI cleanup after agent timeout")
    s.add_argument("--openclaw-bin", default=os.getenv("OPENCLAW_BIN", "openclaw")); s.add_argument("--node-bin", default=os.getenv("NODE_BIN"))
    s.add_argument("--gh-bin", default="gh"); s.add_argument("--channel", default=os.getenv("GITHUB_AGENT_BRIDGE_DEFAULT_CHANNEL", "telegram")); s.add_argument("--to", default=os.getenv("GITHUB_AGENT_BRIDGE_DEFAULT_TO", ""))
    s.set_defaults(func=cmd_run)
    s = sub.add_parser("status"); s.set_defaults(func=cmd_status)
    s = sub.add_parser("pause-executor", help="pause claiming new pending jobs while still allowing enqueue")
    s.add_argument("--reason", default="", help="operator-visible reason for the pause")
    s.set_defaults(func=cmd_pause_executor)
    s = sub.add_parser("resume-executor", help="resume claiming pending jobs")
    s.set_defaults(func=cmd_resume_executor)
    s = sub.add_parser("resize-executor", help="change live executor capacity without restarting")
    s.add_argument("--workers", type=int, required=True, help="desired worker count (at least 1)")
    s.set_defaults(func=cmd_resize_executor)
    s = sub.add_parser("jobs"); s.add_argument("--status"); s.add_argument("--limit", type=int, default=20); s.set_defaults(func=cmd_jobs)
    s = sub.add_parser("retry"); s.add_argument("job_id", type=int); s.set_defaults(func=cmd_retry)
    s = sub.add_parser("dismiss"); s.add_argument("job_id", type=int); s.add_argument("--reason", required=True); s.set_defaults(func=cmd_dismiss)
    s = sub.add_parser("cancel", help="cancel a running job, stop its runtime process, and comment on GitHub")
    s.add_argument("job_id", type=int)
    s.add_argument("--actor", required=True, help="GitHub login of the admin or job owner cancelling the job")
    s.add_argument("--reason", default=None, help="optional cancellation reason")
    s.add_argument("--gh-bin", default="gh")
    s.add_argument("--signal-grace", type=float, default=5.0, help="seconds to wait after SIGTERM before SIGKILL")
    s.add_argument("--no-github-comment", action="store_true", help="skip the GitHub cancellation comment")
    s.set_defaults(func=cmd_cancel)
    s = sub.add_parser("unlock-stale")
    s.add_argument("--older-than", type=int, default=1800)
    s.add_argument("--job-id", type=int, action="append", help="only unlock a specific running job id; repeat for multiple jobs")
    s.set_defaults(func=cmd_unlock_stale)
    s = sub.add_parser("block-running", help="mark orphaned running jobs blocked without retrying them")
    s.add_argument("--older-than", type=int)
    s.add_argument("--job-id", type=int, action="append", help="only block a specific running job id; repeat for multiple jobs")
    s.add_argument(
        "--reason",
        default="The executor process no longer owns this job. It was blocked, not auto-requeued, to avoid duplicate external actions.",
    )
    s.set_defaults(func=cmd_block_running)
    s = sub.add_parser("backfill-trigger-actors", help="fill missing job trigger_actor values from stored GitHub context")
    s.add_argument("--gh-bin", default="gh")
    s.add_argument("--limit", type=int, default=None)
    s.add_argument("--dry-run", action="store_true")
    s.set_defaults(func=cmd_backfill_trigger_actors)
    s = sub.add_parser("monitor")
    s.add_argument("--json", action="store_true", help="emit structured JSON")
    s.add_argument("--no-systemd", action="store_true", help="skip systemd unit checks")
    s.add_argument("--executor-unit", default="github-agent-bridge.service")
    s.add_argument("--reader-timer-unit", default="github-agent-bridge-reader.timer")
    s.add_argument("--reader-service-unit", default="github-agent-bridge-reader.service")
    s.add_argument("--pending-warn-seconds", type=int, default=300)
    s.add_argument("--review-running-warn-seconds", type=int, default=1200)
    s.add_argument("--work-running-warn-seconds", type=int, default=4200)
    s.add_argument("--progress-warn-seconds", type=int, default=600)
    s.add_argument("--database-free-warn-bytes", type=int, default=DEFAULT_DATABASE_FREE_WARN_BYTES)
    s.add_argument("--database-free-warn-percent", type=float, default=DEFAULT_DATABASE_FREE_WARN_PERCENT)
    s.add_argument("--slo-window", choices=("24h", "7d", "30d"), default="7d")
    s.add_argument("--slo-min-samples", type=int, default=20)
    s.add_argument("--slo-breach-observations", type=int, default=3)
    s.add_argument("--slo-recovery-observations", type=int, default=2)
    s.add_argument("--slo-recovery-ratio", type=float, default=0.9)
    s.add_argument("--slo-queue-to-claim-p90-seconds", type=float)
    s.add_argument("--slo-claim-to-first-output-p90-seconds", type=float)
    s.add_argument("--slo-claim-to-done-p90-seconds", type=float)
    s.add_argument("--slo-blocked-rate-percent", type=float)
    s.add_argument("--slo-retry-rate-percent", type=float)
    s.add_argument(
        "--process-sample-retention-seconds",
        type=int,
        default=int(os.getenv("GITHUB_AGENT_BRIDGE_PROCESS_SAMPLE_RETENTION_SECONDS", str(DEFAULT_PROCESS_SAMPLE_RETENTION_SECONDS))),
    )
    s.add_argument("--no-persist-observability", action="store_true", help="skip writing process samples and alert observations")
    s.set_defaults(func=cmd_monitor)
    s = sub.add_parser(
        "audit-webhook",
        help="audit an organization webhook configuration and recent GitHub deliveries",
    )
    s.add_argument("--owner", required=True)
    s.add_argument("--endpoint", required=True, help="exact public webhook URL configured in GitHub")
    s.add_argument("--max-delivery-age-seconds", type=int, default=21600)
    s.add_argument("--failure-threshold", type=int, default=3)
    s.add_argument("--gh-bin", default="gh")
    s.add_argument("--json", action="store_true")
    s.set_defaults(func=cmd_audit_webhook)
    s = sub.add_parser("update", help="check a GitHub release update and record safe reload state")
    s.add_argument("--repo", default=os.getenv("GITHUB_AGENT_BRIDGE_AUTOUPDATE_REPO") or "gisce/github-agent-bridge")
    s.add_argument("--repo-dir", default=os.getenv("GITHUB_AGENT_BRIDGE_AUTOUPDATE_REPO_DIR") or ".")
    s.add_argument("--target-tag", default=os.getenv("GITHUB_AGENT_BRIDGE_AUTOUPDATE_TARGET_TAG"))
    s.add_argument("--gh-bin", default=os.getenv("GITHUB_AGENT_BRIDGE_GH_BIN", "gh"))
    s.add_argument("--executor-unit", default=os.getenv("GITHUB_AGENT_BRIDGE_EXECUTOR_UNIT") or "github-agent-bridge.service")
    s.add_argument("--dashboard-unit", default=os.getenv("GITHUB_AGENT_BRIDGE_DASHBOARD_UNIT") or "github-agent-bridge-dashboard.service")
    s.add_argument("--reader-timer-unit", default=os.getenv("GITHUB_AGENT_BRIDGE_READER_TIMER_UNIT") or "github-agent-bridge-reader.timer")
    s.add_argument("--monitor-timer-unit", default=os.getenv("GITHUB_AGENT_BRIDGE_MONITOR_TIMER_UNIT") or "github-agent-bridge-monitor.timer")
    s.add_argument("--feedback-timer-unit", default=os.getenv("GITHUB_AGENT_BRIDGE_FEEDBACK_TIMER_UNIT") or "github-agent-bridge-feedback.timer")
    s.add_argument("--record", action="store_true", help="persist the update decision in the bridge state table")
    s.add_argument("--apply", action="store_true", help="install the target release and run the plan's immediate systemd actions")
    s.add_argument("--install-command", default=os.getenv("GITHUB_AGENT_BRIDGE_AUTOUPDATE_INSTALL_COMMAND"), help="override the package install command used by --apply")
    s.add_argument("--backup-dir", default=os.getenv("GITHUB_AGENT_BRIDGE_AUTOUPDATE_BACKUP_DIR"), help="directory for SQLite backups before migration updates")
    s.add_argument("--systemctl-bin", default=os.getenv("GITHUB_AGENT_BRIDGE_SYSTEMCTL_BIN", "systemctl"))
    s.add_argument("--openclaw-bin", default=os.getenv("GITHUB_AGENT_BRIDGE_OPENCLAW_BIN", "openclaw"))
    s.add_argument("--skip-install", action="store_true", help="with --apply, run service actions without installing the target package")
    s.add_argument("--skip-migrations", action="store_true", help="with --apply, skip SQLite schema initialization after a migration-tagged install")
    s.add_argument("--skip-systemd-actions", action="store_true", help="with --apply, install the package without running systemd actions")
    s.add_argument("--skip-postchecks", action="store_true", help="with --apply, skip installed-version, service, and queue post-checks")
    s.add_argument("--complete-pending", action="store_true", help="run recorded deferred reload actions once the queue is quiet")
    s.add_argument("--json", action="store_true", help="pretty-print structured JSON")
    s.set_defaults(func=cmd_update)
    s = sub.add_parser("feedback-rules", help="list curated feedback rules")
    s.add_argument("--scope", default="", help="filter by exact scope or scope prefix, e.g. repo:owner/name")
    s.add_argument("--min-confidence", type=float, default=None)
    s.set_defaults(func=cmd_feedback_rules)
    s = sub.add_parser("rules", help="render curated rules for a repository as prompt text")
    s.add_argument("--repo", required=True, help="repository name, e.g. owner/name")
    s.add_argument("--min-confidence", type=float, default=None, help="override policy feedbackLearning.minConfidence")
    s.set_defaults(func=cmd_rules)
    s = sub.add_parser("feedback-events", help="list captured feedback candidates")
    s.add_argument("--scope", default="", help="filter by exact scope or scope prefix, e.g. repo:owner/name")
    s.add_argument("--limit", type=int, default=20)
    s.set_defaults(func=cmd_feedback_events)
    s = sub.add_parser("feedback-rule-add", help="add or reinforce a curated feedback rule")
    s.add_argument("--scope", required=True, help="rule scope, e.g. repo:owner/name")
    s.add_argument("--type", required=True, help="rule category, e.g. style_preference or operating_rule")
    s.add_argument("--rule", required=True, help="curated rule text")
    s.add_argument("--confidence", type=float, default=0.8)
    s.add_argument("--source-event", action="append", default=[], help="feedback event id that supports this rule")
    s.add_argument("--gh-bin", default=os.getenv("GITHUB_AGENT_BRIDGE_GH_BIN", "gh"))
    s.add_argument("--no-react", action="store_true", help="do not add a heart reaction to source feedback comments")
    s.set_defaults(func=cmd_feedback_rule_add)
    s = sub.add_parser("feedback-learn", help="autonomously classify feedback candidates and promote high-confidence rules")
    s.add_argument("--limit", type=int, default=None)
    s.add_argument("--openclaw-bin", default=os.getenv("GITHUB_AGENT_BRIDGE_OPENCLAW_BIN", os.getenv("OPENCLAW_BIN", "openclaw")))
    s.add_argument("--gh-bin", default=os.getenv("GITHUB_AGENT_BRIDGE_GH_BIN", "gh"))
    s.add_argument("--model", default=None)
    s.add_argument("--thinking", default=None)
    s.add_argument("--session-id", default=None)
    s.add_argument("--timeout", type=int, default=180)
    s.add_argument("--auto-approve-confidence", type=float, default=None)
    s.set_defaults(func=cmd_feedback_learn)
    s = sub.add_parser("feedback-proposals", help="list autonomous feedback learning proposals")
    s.add_argument("--status", choices=["", "approved", "rejected", "proposed", "error"], default="")
    s.add_argument("--limit", type=int, default=20)
    s.set_defaults(func=cmd_feedback_proposals)
    s = sub.add_parser("mcp-token-create", help="create an MCP access token")
    s.add_argument("--name", required=True, help="human-readable token name")
    s.add_argument("--user", default=None, help="GitHub login that owns the token")
    s.add_argument("--created-by", default=None, help="GitHub login that issued the token")
    s.add_argument("--expires-at", default=None, help="optional UTC ISO timestamp after which the token is rejected")
    s.set_defaults(func=cmd_mcp_token_create)
    s = sub.add_parser("mcp-tokens", help="list MCP access token records without token secrets")
    s.add_argument("--include-revoked", action="store_true")
    s.add_argument("--user", default=None, help="filter tokens by owning GitHub login")
    s.set_defaults(func=cmd_mcp_tokens)
    s = sub.add_parser("mcp-token-revoke", help="revoke an MCP access token")
    s.add_argument("token_id")
    s.set_defaults(func=cmd_mcp_token_revoke)
    s = sub.add_parser("mcp-serve", help="run the authenticated stdio MCP server")
    s.add_argument("--token", default="", help="MCP token; defaults to GITHUB_AGENT_BRIDGE_MCP_TOKEN")
    s.set_defaults(func=cmd_mcp_serve)
    return p


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    configure_sentry(service=_sentry_service(args))
    return args.func(args)


def _sentry_service(args: argparse.Namespace) -> str:
    command = getattr(getattr(args, "func", None), "__name__", "")
    if command == "cmd_run":
        return "executor"
    if command == "cmd_read_imap_once":
        return "reader"
    if command == "cmd_monitor":
        return "monitor"
    if command.startswith("cmd_feedback"):
        return "feedback"
    if command == "cmd_update":
        return "update"
    if command.startswith("cmd_mcp"):
        return "mcp"
    return "cli"


if __name__ == "__main__":
    raise SystemExit(main())
