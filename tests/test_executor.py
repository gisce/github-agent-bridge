import sqlite3
import threading
import time

import pytest

from github_agent_bridge.dashboard_data import job_session_events
from github_agent_bridge.dispatch import DispatchResult
from github_agent_bridge.executor import ExecutorConfig, ExecutorPool
from github_agent_bridge.models import Notification
from github_agent_bridge.policy import ModelRoute, ModelRoutes, Policy
from github_agent_bridge.queue import JobQueue


@pytest.fixture(autouse=True)
def verified_feedback_authorization(monkeypatch):
    monkeypatch.setattr(
        "github_agent_bridge.queue.resolve_feedback_authorization",
        lambda *args, **kwargs: "mentioned",
    )


def wait_until(predicate, timeout=5):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if predicate():
            return True
        time.sleep(0.01)
    return False


class FakeGitHub:
    def __init__(self, assigned: bool, mentioned: bool = True, non_actionable_review: bool = False, authored: bool = False, answered_url: str | None = None, merged: bool | None = False):
        self.assigned = assigned
        self.mentioned = mentioned
        self.non_actionable_review = non_actionable_review
        self.authored = authored
        self.answered_url = answered_url
        self.merged = merged
        self.followup_url = answered_url or "https://github.com/gisce/erp/issues/27315#issuecomment-2"
        self.eyes = 0
        self.acks = 0
        self.eye_comment_ids = []

    def is_assigned_to_current_user(self, ctx):
        return self.assigned

    def is_pull_request_authored_by_current_user(self, ctx):
        return self.authored

    def pull_request_merged(self, ctx):
        return self.merged

    def issue_comment_addresses_current_user(self, ctx):
        return self.mentioned

    def event_addresses_current_user(self, ctx):
        return self.mentioned

    def is_non_actionable_review(self, ctx):
        return self.non_actionable_review

    def current_user_commented_after(self, ctx):
        return self.answered_url

    def visible_followup_after_trigger(self, ctx):
        return self.followup_url

    def react_eyes(self, ctx):
        self.eyes += 1
        self.eye_comment_ids.append(ctx.comment_id)
        return True

    def react_ack_no_comment(self, ctx):
        self.acks += 1
        return True


class RecordingDispatcher:
    def __init__(self, stdout: str = "ok", stderr: str = "", ok: bool = True, returncode: int = 0, timed_out: bool = False):
        self.jobs = []
        self.stdout = stdout
        self.stderr = stderr
        self.ok = ok
        self.returncode = returncode
        self.timed_out = timed_out

    def dispatch(self, job, policy, reaction_ok=None, activity_callback=None, process_callback=None):
        self.jobs.append(job)
        if process_callback:
            process_callback(
                {
                    "pid": 456,
                    "ppid": 123,
                    "pgid": 456,
                    "sid": 456,
                    "start_time_ticks": 999,
                }
            )
        if activity_callback:
            activity_callback("openclaw_stdout", "OpenClaw CLI output", "thinking about the change")
            activity_callback("openclaw_stderr", "OpenClaw CLI error output", "token=secret ghp_abcdefghijklmnopqrstuvwxyz")
        return DispatchResult(self.ok, self.returncode, self.stdout, self.stderr, self.timed_out, reaction_ok, ["openclaw"])


class CancelableDispatcher:
    def __init__(self):
        self.started = threading.Event()
        self.cancelled = threading.Event()

    def dispatch(self, job, policy, reaction_ok=None, activity_callback=None, process_callback=None):
        if process_callback:
            process_callback(
                {
                    "pid": 456,
                    "ppid": 123,
                    "pgid": 456,
                    "sid": 456,
                    "start_time_ticks": 999,
                }
            )
        self.started.set()
        self.cancelled.wait(timeout=5)
        return DispatchResult(False, 130, "", "executor shutdown requested", cancelled=True)

    def shutdown(self):
        self.cancelled.set()


def enqueue_pr_review(queue: JobQueue):
    notification = Notification(
        uid=2,
        message_id="<gisce/erp/pull/27737/review/4282224025@github.com>",
        subject="Re: [gisce/erp] Endurecer ir.values sin nuevos pickles (PR #27737)",
        from_addr="notifications@github.com",
        body="Copilot wasn't able to review any files in this pull request. https://github.com/gisce/erp/pull/27737#pullrequestreview-4282224025",
    )
    job, state = queue.enqueue(notification, Policy(trusted_orgs={"gisce"}))
    assert state == "enqueued"
    assert job is not None
    assert job.action == "reply_comment"
    assert job.context.review_id == 4282224025
    return job


def enqueue_unaddressed_pr_review(queue: JobQueue):
    notification = Notification(
        uid=6,
        message_id="<gisce/ab-modules/pull/247/review/5439481624@github.com>",
        subject=(
            "Re: [gisce/ab-modules] Notificar las altas pendientes de aprobación "
            "y nuevas solicitudes/reclamaciones en la OV (PR #247)"
        ),
        from_addr="'Luis Ka' via GISCE Bot <giscebot@gisce.net>",
        body=(
            "@lcbautista requested changes on this pull request.\n\n"
            "Mou-lo tot a un modul `gisceov_distri_ab`, tot el que sigui OV de "
            "distri d'AB, que vagi a aquest modul.\n\n"
            "-- \n"
            "Reply to this email directly or view it on GitHub:\n"
            "https://github.com/gisce/ab-modules/pull/247#pullrequestreview-5439481624\n"
            "You are receiving this because your review was requested."
        ),
        metadata={"feedback_actionability": "defer_to_executor"},
    )
    job, state = queue.enqueue(
        notification,
        Policy(
            source_from=("notifications@github.com", "giscebot@gisce.net"),
            trusted_orgs={"gisce"},
        ),
    )
    assert state == "enqueued"
    assert job is not None
    assert job.action == "reply_comment"
    queue.update_work_intent(job.id, "work_allowed", "reproduce job 7549 classifier result")
    updated = queue.get(job.id)
    assert updated is not None
    return updated


def enqueue_pr_comment(queue: JobQueue):
    notification = Notification(
        uid=1,
        message_id="<gisce/erp/pull/27315/c1@github.com>",
        subject="Re: [gisce/erp] Permitir caller en los dominios (PR #27315)",
        from_addr="notifications@github.com",
        body="@pilipilisbot però la transacció en què s'executa que entra per eval_domain és readonly https://github.com/gisce/erp/pull/27315#issuecomment-1",
    )
    job, state = queue.enqueue(notification, Policy(trusted_orgs={"gisce"}))
    assert state == "enqueued"
    assert job is not None
    assert job.action == "reply_comment"
    assert job.work_intent == "review_only"
    return job


def enqueue_pr_comment_from(queue: JobQueue, actor: str, uid: int, message_id: str, comment_id: int):
    notification = Notification(
        uid=uid,
        message_id=message_id,
        subject="Re: [gisce/erp] Permitir caller en los dominios (PR #27315)",
        from_addr=f"{actor} <notifications@github.com>",
        body=f"@pilipilisbot fes-ho https://github.com/gisce/erp/pull/27315#issuecomment-{comment_id}",
    )
    job, state = queue.enqueue(notification, Policy(trusted_orgs={"gisce"}))
    assert job is not None
    return job, state


def enqueue_workflow_run_failed(queue: JobQueue):
    notification = Notification(
        uid=3,
        message_id="<gisce/erp/actions/runs/26325244472@github.com>",
        subject="[gisce/erp] Run failed: tests - main",
        from_addr="notifications@github.com",
        body="Run failed: https://github.com/gisce/erp/actions/runs/26325244472",
    )
    job, state = queue.enqueue(notification, Policy(trusted_orgs={"gisce"}))
    assert state == "enqueued"
    assert job is not None
    assert job.action == "workflow_run_failed"
    return job


def enqueue_sync_after_merge(queue: JobQueue):
    notification = Notification(
        uid=4,
        message_id="<gisce/github-agent-bridge/pull/96/merged@github.com>",
        subject="Re: [gisce/github-agent-bridge] feat: isolate OpenClaw sessions per work key (PR #96)",
        from_addr="notifications@github.com",
        body="Merged #96 into main. https://github.com/gisce/github-agent-bridge/pull/96",
    )
    job, state = queue.enqueue(notification, Policy(trusted_orgs={"gisce"}))
    assert state == "enqueued"
    assert job is not None
    assert job.action == "sync_after_merge"
    return job


def enqueue_pr_root_open_issue(queue: JobQueue, monkeypatch):
    monkeypatch.setattr(
        "github_agent_bridge.queue.resolve_github_event_for_notification",
        lambda notification, ctx: None,
    )
    monkeypatch.setattr(
        "github_agent_bridge.actors.github_actor_details_for_context",
        lambda ctx, *, gh_bin="gh": None,
    )
    notification = Notification(
        uid=5,
        message_id="<gisce/github-agent-bridge/pull/268/issue_event/32668850070@github.com>",
        subject="Re: [gisce/github-agent-bridge] fix: allow updates with paused pending jobs (PR #268)",
        from_addr="ecarreras <notifications@github.com>",
        body=(
            "Timeline notification.\n"
            "https://github.com/gisce/github-agent-bridge/pull/268#event-32668850070\n"
            "You are receiving this because you were assigned."
        ),
    )
    job, state = queue.enqueue(
        notification,
        Policy(trusted_orgs={"gisce"}, bot_logins={"giscebot"}),
    )
    assert state == "enqueued"
    assert job is not None
    assert job.action == "open_issue"
    assert job.work_intent == "work_allowed"
    return job


def test_pr_root_work_event_is_skipped_when_pr_is_already_merged(
    tmp_path, monkeypatch
):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_root_open_issue(queue, monkeypatch)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=True, merged=True)

    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        dispatcher,
        github=github,
        config=ExecutorConfig(run_once=True),
    )

    assert pool.work_one("worker-test") is True
    assert dispatcher.jobs == []
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"
    assert stored.last_error is None
    assert stored.terminal_outcome == "no_op"
    assert stored.outcome_reason == "stale_merged_pull_request"
    events = job_session_events(queue.path, job.id)
    assert any(event["event_type"] == "stale_pr_event" for event in events)


def test_pr_root_work_event_blocks_when_pr_state_cannot_be_revalidated(
    tmp_path, monkeypatch
):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_root_open_issue(queue, monkeypatch)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=True, merged=None)

    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        dispatcher,
        github=github,
        config=ExecutorConfig(run_once=True),
    )

    assert pool.work_one("worker-test") is True
    assert dispatcher.jobs == []
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "blocked"
    assert "could not revalidate pull request state" in stored.last_error


def test_pr_root_work_event_dispatches_when_pr_is_still_open(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_root_open_issue(queue, monkeypatch)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=True, merged=False)

    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        dispatcher,
        github=github,
        config=ExecutorConfig(run_once=True),
    )

    assert pool.work_one("worker-test") is True
    assert [dispatched.id for dispatched in dispatcher.jobs] == [job.id]
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"
    assert stored.terminal_outcome == "completed"
    assert stored.outcome_reason == "agent_completed"


def test_assigned_pr_comment_keeps_review_only_without_explicit_write_request(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher()

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=FakeGitHub(assigned=True), config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert dispatcher.jobs[0].work_intent == "review_only"
    stored = queue.get(dispatcher.jobs[0].id)
    assert stored is not None
    assert stored.work_intent == "review_only"
    event_types = [event["event_type"] for event in job_session_events(queue.path, stored.id)]
    assert "action_mode_retained" in event_types


def test_executor_records_session_activity_events(tmp_path):
    db = tmp_path / "bridge.sqlite3"
    queue = JobQueue(db)
    enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher()

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=FakeGitHub(assigned=False, mentioned=True), config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    event_types = [event["event_type"] for event in job_session_events(db, dispatcher.jobs[0].id)]
    assert event_types == [
        "claimed",
        "dispatch_started",
        "model_route_selected",
        "process_registered",
        "openclaw_stdout",
        "openclaw_stderr",
        "dispatch_finished",
        "done",
    ]
    route_event = job_session_events(db, dispatcher.jobs[0].id)[2]
    assert route_event["detail"] == "OpenClaw default model route"
    stderr_event = job_session_events(db, dispatcher.jobs[0].id)[5]
    assert stderr_event["detail"] == "token=[redacted] [redacted]"


def test_session_activity_recovers_after_transient_database_lock(tmp_path):
    class PausingActivityDispatcher(RecordingDispatcher):
        def __init__(self):
            super().__init__()
            self.ready = threading.Event()
            self.resume = threading.Event()

        def dispatch(
            self,
            job,
            policy,
            reaction_ok=None,
            activity_callback=None,
            process_callback=None,
        ):
            self.jobs.append(job)
            if process_callback:
                process_callback(
                    {
                        "pid": 456,
                        "ppid": 123,
                        "pgid": 456,
                        "sid": 456,
                        "start_time_ticks": 999,
                    }
                )
            self.ready.set()
            assert self.resume.wait(timeout=2)
            assert activity_callback is not None
            activity_callback(
                "openclaw_stdout", "OpenClaw CLI output", "persist after contention"
            )
            return DispatchResult(True, 0, "ok", "", False, reaction_ok, ["openclaw"])

    db = tmp_path / "bridge.sqlite3"
    queue = JobQueue(db)
    job = enqueue_pr_comment(queue)
    queue.database.timeout_seconds = 0.01
    queue.database.busy_timeout_ms = 10
    dispatcher = PausingActivityDispatcher()
    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        dispatcher,
        github=FakeGitHub(assigned=True),
        config=ExecutorConfig(run_once=True, idle_sleep_seconds=0.01),
    )
    worker = threading.Thread(target=pool.work_one, args=("worker-test",))
    worker.start()
    assert dispatcher.ready.wait(timeout=2)
    locker = sqlite3.connect(db, isolation_level=None)
    locker.execute("BEGIN IMMEDIATE")
    try:
        dispatcher.resume.set()
        worker.join(timeout=0.1)
        assert worker.is_alive() is True
    finally:
        locker.commit()
        locker.close()
        worker.join(timeout=2)

    assert worker.is_alive() is False
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"
    events = job_session_events(db, job.id)
    assert any(
        event["event_type"] == "openclaw_stdout"
        and event["detail"] == "persist after contention"
        for event in events
    )


def test_session_activity_does_not_hide_non_contention_database_errors(
    tmp_path, monkeypatch
):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    pool = ExecutorPool(queue, Policy(), RecordingDispatcher())

    def fail_session_event(*args, **kwargs):
        raise sqlite3.OperationalError("no such table: job_session_events")

    monkeypatch.setattr(queue, "add_session_event", fail_session_event)

    with pytest.raises(sqlite3.OperationalError, match="no such table"):
        pool._record_session_activity(
            "worker-test",
            1,
            "openclaw_stdout",
            "OpenClaw CLI output",
            "detail",
        )


def test_dispatched_job_completion_pushes_trigger_actor(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job, state = enqueue_pr_comment_from(queue, "ecarreras", 1, "<gisce/erp/pull/27315/ecarreras@github.com>", 1)
    assert state == "enqueued"
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=True)
    notifications = []
    monkeypatch.setattr("github_agent_bridge.executor.notify_job_completion", lambda *args, **kwargs: notifications.append((args, kwargs)) or {"sent": 1})

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert notifications[0][0] == (queue.path,)
    assert notifications[0][1] == {
        "actors": ["ecarreras"],
        "job_id": job.id,
        "work_key": "gisce/erp#27315",
        "status": "done",
        "summary": "👀 reaction ok + agent dispatch queued",
        "detail": "followup_url=https://github.com/gisce/erp/issues/27315#issuecomment-2; ok",
        "followup_url": "https://github.com/gisce/erp/issues/27315#issuecomment-2",
    }


def test_dispatched_job_completion_pushes_coalesced_trigger_actors(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job, state = enqueue_pr_comment_from(queue, "ecarreras", 1, "<gisce/erp/pull/27315/ecarreras@github.com>", 1)
    assert state == "enqueued"
    _, state = enqueue_pr_comment_from(queue, "marc", 2, "<gisce/erp/pull/27315/marc@github.com>", 2)
    assert state == "coalesced"
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=True)
    notifications = []
    monkeypatch.setattr("github_agent_bridge.executor.notify_job_completion", lambda *args, **kwargs: notifications.append(kwargs) or {"sent": 1})

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert notifications[0]["actors"] == ["ecarreras", "marc"]
    assert notifications[0]["job_id"] == job.id


def test_skipped_job_does_not_emit_completion_push(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    enqueue_pr_comment_from(queue, "ecarreras", 1, "<gisce/erp/pull/27315/ecarreras@github.com>", 1)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=False, mentioned=False)
    notifications = []
    monkeypatch.setattr("github_agent_bridge.executor.notify_job_completion", lambda *args, **kwargs: notifications.append(kwargs) or {"sent": 1})

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert dispatcher.jobs == []
    assert notifications == []


def test_paused_executor_does_not_claim_pending_jobs(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    queue.pause_executor("upgrade window")
    dispatcher = RecordingDispatcher()

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=FakeGitHub(assigned=True), config=ExecutorConfig(run_once=True))

    assert pool.work_one("worker-test") is False
    assert dispatcher.jobs == []
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "pending"


def test_executor_records_selected_model_route_session_event(tmp_path):
    db = tmp_path / "bridge.sqlite3"
    queue = JobQueue(db)
    enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher()
    policy = Policy(
        trusted_orgs={"gisce"},
        model_routes=ModelRoutes(
            by_intent={
                "review_only": ModelRoute(
                    model="openai/gpt-5.4-mini",
                    thinking="medium",
                )
            }
        ),
    )

    pool = ExecutorPool(queue, policy, dispatcher, github=FakeGitHub(assigned=False, mentioned=True), config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    events = job_session_events(db, dispatcher.jobs[0].id)
    route_event = next(event for event in events if event["event_type"] == "model_route_selected")
    assert route_event["summary"] == "OpenClaw model route selected"
    assert route_event["detail"] == "model=openai/gpt-5.4-mini thinking=medium"


def test_unassigned_mentioned_pr_comment_stays_review_only(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher()

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=FakeGitHub(assigned=False, mentioned=True), config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert dispatcher.jobs[0].work_intent == "review_only"
    stored = queue.get(dispatcher.jobs[0].id)
    assert stored is not None
    assert stored.work_intent == "review_only"


def test_coalesced_notifications_are_reacted_to_before_dispatch(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    enqueue_pr_comment(queue)
    notification = Notification(
        uid=2,
        message_id="<gisce/erp/pull/27315/c2@github.com>",
        subject="Re: [gisce/erp] Permitir caller en los dominios (PR #27315)",
        from_addr="notifications@github.com",
        body="@pilipilisbot segon comentari https://github.com/gisce/erp/pull/27315#issuecomment-2",
    )
    job, state = queue.enqueue(notification, Policy(trusted_orgs={"gisce"}))
    assert state == "coalesced"
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=False, mentioned=True)

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert len(dispatcher.jobs) == 1
    assert dispatcher.jobs[0].id == job.id
    assert 2 in github.eye_comment_ids


def test_pending_job_is_acknowledged_before_a_worker_claims_it(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    github = FakeGitHub(assigned=False, mentioned=True)
    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), RecordingDispatcher(), github=github)

    assert pool.acknowledge_one() is True

    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "pending"
    assert stored.attempts == 0
    assert github.eye_comment_ids == [1]
    assert queue.acknowledgement_ok(job.id) is True


def test_worker_does_not_repeat_a_successful_queued_acknowledgement(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    enqueue_pr_comment(queue)
    github = FakeGitHub(assigned=False, mentioned=True)
    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), RecordingDispatcher(), github=github)

    assert pool.acknowledge_one() is True
    assert pool.work_one("worker-test") is True

    assert github.eye_comment_ids == [1]


def test_failed_queued_acknowledgement_is_retried_once_by_worker(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    enqueue_pr_comment(queue)
    github = FakeGitHub(assigned=False, mentioned=True)
    github.react_eyes = lambda ctx: False
    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), RecordingDispatcher(), github=github)

    assert pool.acknowledge_one() is True
    github.react_eyes = lambda ctx: True
    assert pool.work_one("worker-test") is True

    assert queue.acknowledgement_ok(1) is True


def test_bot_authored_pr_review_comment_keeps_review_only_without_explicit_write_request(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher()

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=FakeGitHub(assigned=False, mentioned=True, authored=True), config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert dispatcher.jobs[0].work_intent == "review_only"
    stored = queue.get(dispatcher.jobs[0].id)
    assert stored is not None
    assert stored.work_intent == "review_only"
    event_types = [event["event_type"] for event in job_session_events(queue.path, stored.id)]
    assert "action_mode_retained" in event_types


def test_unassigned_unmentioned_pr_comment_reacts_without_dispatch(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=False, mentioned=False)

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert dispatcher.jobs == []
    assert github.eyes == 1
    assert github.acks == 1
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"


def test_unassigned_unmentioned_pr_review_is_skipped_without_dispatch(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_unaddressed_pr_review(queue)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=False, mentioned=False, authored=False)

    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        dispatcher,
        github=github,
        config=ExecutorConfig(run_once=True),
    )

    assert pool.work_one("worker-test") is True
    assert dispatcher.jobs == []
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"
    events = job_session_events(queue.path, job.id)
    assert any(event["event_type"] == "non_actionable_feedback" for event in events)


def test_bot_authored_pr_review_remains_actionable_without_mention(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_unaddressed_pr_review(queue)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=False, mentioned=False, authored=True)

    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        dispatcher,
        github=github,
        config=ExecutorConfig(run_once=True),
    )

    assert pool.work_one("worker-test") is True
    assert [dispatched.id for dispatched in dispatcher.jobs] == [job.id]


def test_feedback_guard_cannot_be_bypassed_by_action_reclassification(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_unaddressed_pr_review(queue)
    with queue.connect() as con:
        con.execute("UPDATE jobs SET action='open_issue' WHERE id=?", (job.id,))
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=False, mentioned=False, authored=False)

    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        dispatcher,
        github=github,
        config=ExecutorConfig(run_once=True),
    )

    assert pool.work_one("worker-test") is True
    assert dispatcher.jobs == []
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"
    assert any(
        event["event_type"] == "non_actionable_feedback"
        for event in job_session_events(queue.path, job.id)
    )


def test_first_attempt_dispatches_even_when_bot_already_commented_after_trigger(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=True, answered_url="https://github.com/gisce/erp/pull/27315#issuecomment-2")

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert len(dispatcher.jobs) == 1
    assert dispatcher.jobs[0].id == job.id
    assert github.eyes == 1
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"


def test_retry_dispatches_even_when_prior_bot_comment_exists(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=True, answered_url="https://github.com/gisce/erp/pull/27315#issuecomment-2")

    queue.requeue_running(job.id, "simulate retry")
    with queue.connect() as con:
        con.execute("UPDATE jobs SET attempts=1, status='pending' WHERE id=?", (job.id,))

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert len(dispatcher.jobs) == 1
    assert dispatcher.jobs[0].id == job.id
    assert github.eyes == 1
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"


def test_work_allowed_dispatch_auto_retries_once_without_visible_github_followup(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    queue.update_work_intent(job.id, "work_allowed", "explicit implementation request")
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=True)
    github.followup_url = None

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert dispatcher.jobs
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "pending"
    assert stored.last_error is None
    assert stored.attempts == 1


def test_work_allowed_dispatch_blocks_after_auto_retry_without_visible_github_followup(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    queue.update_work_intent(job.id, "work_allowed", "explicit implementation request")
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=True)
    github.followup_url = None

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True
    assert pool.work_one("worker-test") is True

    assert len(dispatcher.jobs) == 2
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "blocked"
    assert stored.last_error == "ok"
    assert stored.attempts == 2


def test_reply_comment_duplicate_noop_without_followup_is_done(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher(
        stdout=(
            "No GitHub follow-up comment was appropriate because the thread already contains "
            "the same answer. Adding another comment would be duplicate noise."
        )
    )
    github = FakeGitHub(assigned=True)
    github.followup_url = None

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert dispatcher.jobs[0].id == job.id
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"
    assert stored.last_error is None
    assert stored.terminal_outcome == "no_op"
    assert stored.outcome_reason == "duplicate_followup"


def test_workflow_run_failed_dispatch_does_not_require_thread_followup(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_workflow_run_failed(queue)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=False, mentioned=False)
    github.followup_url = None

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert dispatcher.jobs
    assert github.eyes == 1
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"
    assert stored.terminal_outcome == "completed"
    assert stored.outcome_reason == "agent_completed"


def test_sync_after_merge_noop_duplicate_followup_is_done(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_sync_after_merge(queue)
    dispatcher = RecordingDispatcher(
        stdout=(
            "Post-merge cleanup rechecked for PR #96.\n"
            "No GitHub follow-up comment was appropriate because the thread already contains "
            "the same concrete cleanup/status. Adding another comment would be duplicate noise."
        )
    )
    github = FakeGitHub(assigned=False, mentioned=False)
    github.followup_url = None

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert dispatcher.jobs[0].id == job.id
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"
    assert stored.last_error is None


def test_sync_after_merge_repeat_without_followup_is_done(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_sync_after_merge(queue)
    dispatcher = RecordingDispatcher(
        stdout=(
            "No GitHub follow-up was appropriate because this was a repeat sync-after-merge "
            "event with no new repository state; the prior cleanup note already covered it."
        )
    )
    github = FakeGitHub(assigned=False, mentioned=False)
    github.followup_url = None

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"
    assert stored.last_error is None


def test_transient_dispatch_failure_is_requeued(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher(
        stderr="GatewayClientRequestError: Error: CLI transcript compaction failed for openai/gpt-5.5: Summarization failed: Connection error.",
        ok=False,
        returncode=1,
    )

    github = FakeGitHub(assigned=True)
    github.followup_url = None

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "pending"
    assert stored.last_error is None
    assert stored.attempts == 1
    assert stored.metadata["fresh_session_on_retry"] is True

    assert pool.work_one("worker-test") is True
    retry = dispatcher.jobs[-1]
    assert retry.attempts == 2
    events = job_session_events(queue.path, job.id, limit=50)
    assert any(event["event_type"] == "session_rescue_selected" for event in events)


def test_transient_dispatch_failure_blocks_after_retry_budget(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher(
        stderr="GatewayClientRequestError: Error: codex app-server client closed before turn completed",
        ok=False,
        returncode=1,
    )
    config = ExecutorConfig(run_once=True, transient_dispatch_retries=1)
    github = FakeGitHub(assigned=True)
    github.followup_url = None

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=config)
    assert pool.work_one("worker-test") is True
    assert pool.work_one("worker-test") is True

    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "blocked"
    assert "codex app-server client closed" in stored.last_error


def test_dispatch_failure_after_visible_followup_is_blocked_without_retry(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher(
        stderr="GatewayClientRequestError: Error: CLI transcript compaction failed for openai/gpt-5.5: Summarization failed: Connection error.",
        ok=False,
        returncode=1,
    )
    github = FakeGitHub(assigned=True, answered_url="https://github.com/gisce/erp/issues/27315#issuecomment-2")

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "blocked"
    assert stored.attempts == 1
    assert "followup_url=https://github.com/gisce/erp/issues/27315#issuecomment-2" in stored.last_error
    assert "dispatch failed rc=1" in stored.last_error
    assert "CLI transcript compaction failed" in stored.last_error


def test_non_actionable_review_reacts_without_dispatch_even_when_assigned(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_review(queue)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=True, non_actionable_review=True)

    pool = ExecutorPool(queue, Policy(trusted_orgs={"gisce"}), dispatcher, github=github, config=ExecutorConfig(run_once=True))
    assert pool.work_one("worker-test") is True

    assert dispatcher.jobs == []
    assert github.eyes == 1
    assert github.acks == 1
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "done"


def test_run_blocks_orphaned_jobs_before_claiming_new_work(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    queue.record_worker_heartbeat("old-executor/worker-0", "old-executor", 123, "idle")
    queue.record_worker_heartbeat("older-executor/worker-0", "older-executor", 456, "running")
    job = enqueue_pr_comment(queue)
    queue.claim_next("executor-that-no-longer-exists/worker-0")
    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        RecordingDispatcher(),
        github=FakeGitHub(assigned=True),
        config=ExecutorConfig(run_once=True),
    )

    pool.run()

    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "blocked"
    assert "No prior executor process owns" in stored.last_error
    with queue.connect() as con:
        heartbeats = con.execute("SELECT * FROM worker_heartbeats").fetchall()
    assert len(heartbeats) == 1
    heartbeat = heartbeats[0]
    assert heartbeat is not None
    assert heartbeat["executor_id"] == pool.executor_id
    assert heartbeat["pid"] > 0


def test_heartbeat_loop_recovers_after_transient_database_lock(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    queue.database.timeout_seconds = 0.01
    queue.database.busy_timeout_ms = 10
    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        RecordingDispatcher(),
        github=FakeGitHub(assigned=True),
        config=ExecutorConfig(idle_sleep_seconds=0.01, heartbeat_interval_seconds=0.01),
    )
    worker_id = f"{pool.executor_id}/worker-0"
    pool._set_worker_state(worker_id, "idle")
    attempted = threading.Event()
    succeeded = threading.Event()
    original = queue.record_worker_heartbeat

    def record_heartbeat(*args, **kwargs):
        attempted.set()
        result = original(*args, **kwargs)
        succeeded.set()
        return result

    monkeypatch.setattr(queue, "record_worker_heartbeat", record_heartbeat)
    locker = sqlite3.connect(queue.path, isolation_level=None)
    locker.execute("BEGIN IMMEDIATE")
    thread = threading.Thread(target=pool._heartbeat_loop, args=(worker_id,))
    thread.start()
    try:
        assert attempted.wait(timeout=1)
        assert succeeded.wait(timeout=0.05) is False
        assert thread.is_alive() is True
        locker.commit()
        assert succeeded.wait(timeout=2)
    finally:
        if locker.in_transaction:
            locker.rollback()
        locker.close()
        pool.stop_event.set()
        thread.join(timeout=2)
    assert thread.is_alive() is False
    with queue.connect() as con:
        heartbeat = con.execute(
            "SELECT recent_error_count FROM worker_heartbeats WHERE worker_id=?",
            (worker_id,),
        ).fetchone()
    assert heartbeat["recent_error_count"] >= 1


def test_acknowledgement_loop_recovers_after_transient_database_lock(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    queue.database.timeout_seconds = 0.01
    queue.database.busy_timeout_ms = 10
    github = FakeGitHub(assigned=True)
    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        RecordingDispatcher(),
        github=github,
        config=ExecutorConfig(idle_sleep_seconds=0.01),
    )
    attempted = threading.Event()
    reacted = threading.Event()
    original_claim = queue.claim_acknowledgement
    original_react = github.react_eyes

    def claim_acknowledgement(*args, **kwargs):
        attempted.set()
        return original_claim(*args, **kwargs)

    def react_eyes(ctx):
        result = original_react(ctx)
        reacted.set()
        return result

    monkeypatch.setattr(queue, "claim_acknowledgement", claim_acknowledgement)
    monkeypatch.setattr(github, "react_eyes", react_eyes)
    locker = sqlite3.connect(queue.path, isolation_level=None)
    locker.execute("BEGIN IMMEDIATE")
    thread = threading.Thread(target=pool._acknowledgement_loop)
    thread.start()
    try:
        assert attempted.wait(timeout=1)
        assert reacted.wait(timeout=0.05) is False
        assert thread.is_alive() is True
        locker.commit()
        assert reacted.wait(timeout=2)
    finally:
        if locker.in_transaction:
            locker.rollback()
        locker.close()
        pool.stop_event.set()
        thread.join(timeout=2)
    assert thread.is_alive() is False
    assert queue.acknowledgement_ok(job.id) is True


def test_worker_recovers_after_transient_database_lock_before_claim(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher()
    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        dispatcher,
        github=FakeGitHub(assigned=True),
        config=ExecutorConfig(run_once=True, idle_sleep_seconds=0.001),
    )
    original_claim = queue.claim_next
    attempts = 0

    def claim_next(*args, **kwargs):
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            raise sqlite3.OperationalError("database is locked")
        return original_claim(*args, **kwargs)

    monkeypatch.setattr(queue, "claim_next", claim_next)

    assert pool.work_one("worker-test") is True
    assert attempts == 2
    assert [dispatched.id for dispatched in dispatcher.jobs] == [job.id]


def test_worker_can_drain_while_database_lock_blocks_claim(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    queue.database.timeout_seconds = 0.01
    queue.database.busy_timeout_ms = 10
    dispatcher = RecordingDispatcher()
    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        dispatcher,
        github=FakeGitHub(assigned=True),
        config=ExecutorConfig(
            idle_sleep_seconds=0.5,
            heartbeat_interval_seconds=0.01,
        ),
    )
    claim_attempted = threading.Event()
    original_claim = queue.claim_next

    def claim_next(*args, **kwargs):
        claim_attempted.set()
        return original_claim(*args, **kwargs)

    monkeypatch.setattr(queue, "claim_next", claim_next)
    locker = sqlite3.connect(queue.path, isolation_level=None)
    locker.execute("BEGIN IMMEDIATE")
    slot = pool._spawn_worker()
    drained = threading.Event()

    def mark_draining():
        pool._mark_worker_draining(slot)
        drained.set()

    drain_thread = threading.Thread(target=mark_draining)
    try:
        assert claim_attempted.wait(timeout=1)
        drain_thread.start()
        assert drained.wait(timeout=0.25)
        assert locker.in_transaction is True
    finally:
        if locker.in_transaction:
            locker.rollback()
        locker.close()
        if drain_thread.ident is not None:
            drain_thread.join(timeout=2)
        pool._request_shutdown()
        slot.worker_thread.join(timeout=2)
        slot.heartbeat_thread.join(timeout=2)

    assert drain_thread.is_alive() is False
    assert slot.worker_thread.is_alive() is False
    assert dispatcher.jobs == []
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "pending"


def test_worker_does_not_hide_non_contention_database_error_before_claim(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    pool = ExecutorPool(queue, Policy(), RecordingDispatcher())

    def fail_claim(*args, **kwargs):
        raise sqlite3.OperationalError("malformed database schema")

    monkeypatch.setattr(queue, "claim_next", fail_claim)

    with pytest.raises(sqlite3.OperationalError, match="malformed database schema"):
        pool.work_one("worker-test")


def test_heartbeat_loop_does_not_hide_non_contention_database_errors(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    pool = ExecutorPool(queue, Policy(), RecordingDispatcher())

    def fail_heartbeat(*args, **kwargs):
        raise sqlite3.OperationalError("no such table: worker_heartbeats")

    monkeypatch.setattr(queue, "record_worker_heartbeat", fail_heartbeat)

    with pytest.raises(sqlite3.OperationalError, match="no such table"):
        pool._heartbeat_loop("worker-test")


def test_run_stops_when_heartbeat_hits_fatal_storage_error(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    pool = ExecutorPool(
        queue,
        Policy(),
        RecordingDispatcher(),
        config=ExecutorConfig(run_once=True),
    )

    def fail_heartbeat(*args, **kwargs):
        raise sqlite3.OperationalError("disk I/O error")

    monkeypatch.setattr(queue, "record_worker_heartbeat", fail_heartbeat)

    with pytest.raises(
        RuntimeError,
        match=r"executor worker terminated unexpectedly: .*/heartbeat: OperationalError: disk I/O error",
    ):
        pool.run()

    assert pool.stop_event.is_set() is True


@pytest.mark.parametrize(
    ("claim_method", "component", "cleanup_fails"),
    [
        ("claim_acknowledgement", "acknowledgements", False),
        ("claim_acknowledgement", "acknowledgements", True),
        ("claim_commit_status", "commit-status", False),
    ],
)
def test_run_stops_when_outbox_claim_hits_fatal_storage_error(
    tmp_path, monkeypatch, claim_method, component, cleanup_fails
):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    dispatcher = RecordingDispatcher()
    github = FakeGitHub(assigned=True)
    pool = ExecutorPool(
        queue, Policy(), dispatcher, github=github,
        config=ExecutorConfig(workers=1, idle_sleep_seconds=0.01),
    )
    failure = sqlite3.OperationalError("disk I/O error")
    failure.sqlite_errorcode = sqlite3.SQLITE_IOERR_READ
    worker_started = threading.Event()
    calls = 0

    def fail_claim(*args, **kwargs):
        nonlocal calls
        calls += 1
        assert worker_started.wait(timeout=2)
        raise failure

    monkeypatch.setattr(queue, claim_method, fail_claim)
    # Keep the job pending to exercise the publisher, not the job worker.
    def pause_worker():
        worker_started.set()
        return True

    monkeypatch.setattr(queue, "executor_paused", pause_worker)
    if cleanup_fails:
        original_block_running = queue.block_running

        def fail_shutdown_cleanup(*args, **kwargs):
            if "locked_by" in kwargs:
                raise sqlite3.OperationalError("shutdown write failed")
            return original_block_running(*args, **kwargs)

        monkeypatch.setattr(queue, "block_running", fail_shutdown_cleanup)

    # Give a broken supervisor a bounded exit without masking the missing error.
    watchdog = threading.Timer(5, pool._request_shutdown)
    watchdog.start()
    try:
        with pytest.raises(
            RuntimeError, match=rf"{component}: OperationalError: disk I/O error"
        ) as exc_info:
            pool.run()
    finally:
        watchdog.cancel()
        watchdog.join()

    assert exc_info.value.__cause__ is failure
    if cleanup_fails:
        assert "shutdown write failed" in " ".join(exc_info.value.__notes__)
    assert pool.stop_event.is_set()
    assert calls == 1
    if component == "acknowledgements":
        assert github.eyes == 0
    assert dispatcher.jobs == []
    assert queue.get(job.id).status == "pending"
    assert pool._executor_lock_file is None


@pytest.mark.parametrize("publisher_fails", [False, True])
def test_run_reports_worker_count_poll_failure_with_shutdown_write_failure(
    tmp_path, monkeypatch, publisher_fails
):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    pool = ExecutorPool(
        queue, Policy(), RecordingDispatcher(), github=FakeGitHub(assigned=True),
        config=ExecutorConfig(workers=1, idle_sleep_seconds=0.01),
    )
    publisher_error = sqlite3.OperationalError("publisher disk I/O error")
    poll_error = sqlite3.OperationalError("worker count read failed")
    poll_started = threading.Event()

    def fail_claim(*args, **kwargs):
        assert poll_started.wait(timeout=5)
        raise publisher_error

    def fail_poll(fallback):
        if publisher_fails:
            poll_started.set()
            # The supervisor sets stop only after recording the publisher failure.
            assert pool.stop_event.wait(timeout=5)
        raise poll_error

    original_block_running = queue.block_running

    def fail_shutdown_cleanup(*args, **kwargs):
        if "locked_by" in kwargs:
            raise sqlite3.OperationalError("shutdown write failed")
        return original_block_running(*args, **kwargs)

    if publisher_fails:
        monkeypatch.setattr(queue, "claim_acknowledgement", fail_claim)
    monkeypatch.setattr(queue, "executor_worker_count", fail_poll)
    monkeypatch.setattr(queue, "block_running", fail_shutdown_cleanup)

    if publisher_fails:
        with pytest.raises(
            RuntimeError, match=r"/acknowledgements: OperationalError: publisher disk I/O error"
        ) as exc_info:
            pool.run()
        assert exc_info.value.__cause__ is publisher_error
        assert any("worker count read failed" in note for note in exc_info.value.__notes__)
    else:
        with pytest.raises(sqlite3.OperationalError, match="worker count read failed") as exc_info:
            pool.run()
        assert exc_info.value is poll_error
    assert any("shutdown write failed" in note for note in exc_info.value.__notes__)
    assert pool._executor_lock_file is None


def test_acknowledgement_loop_does_not_hide_non_contention_database_errors(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    pool = ExecutorPool(queue, Policy(), RecordingDispatcher())

    def fail_acknowledgement():
        raise sqlite3.OperationalError("malformed database schema")

    monkeypatch.setattr(pool, "acknowledge_one", fail_acknowledgement)

    with pytest.raises(sqlite3.OperationalError, match="malformed database schema"):
        pool._acknowledgement_loop()


def test_acknowledgement_loop_does_not_retry_after_external_reaction(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    github = FakeGitHub(assigned=True)
    pool = ExecutorPool(queue, Policy(), RecordingDispatcher(), github=github)
    monkeypatch.setattr(
        queue,
        "claim_acknowledgement",
        lambda job_id=None: (1, job.id, job.context),
    )

    finish_calls = 0

    def fail_finish(*args, **kwargs):
        nonlocal finish_calls
        finish_calls += 1
        raise sqlite3.OperationalError("database is locked")

    monkeypatch.setattr(queue, "finish_acknowledgement", fail_finish)

    with pytest.raises(sqlite3.OperationalError, match="database is locked"):
        pool._acknowledgement_loop()
    assert github.eyes == 1
    assert finish_calls == 1


def test_shutdown_cancels_dispatch_and_blocks_job_without_requeue(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    dispatcher = CancelableDispatcher()
    github = FakeGitHub(assigned=True)
    github.followup_url = None
    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        dispatcher,
        github=github,
        config=ExecutorConfig(workers=1),
    )
    thread = threading.Thread(target=pool.run)
    thread.start()
    assert dispatcher.started.wait(timeout=5)

    pool._request_shutdown()
    thread.join(timeout=5)

    assert thread.is_alive() is False
    stored = queue.get(job.id)
    assert stored is not None
    assert stored.status == "blocked"
    assert stored.attempts == 1
    assert "executor shutdown requested" in stored.last_error


def test_runtime_resize_scales_up_then_drains_busy_workers(tmp_path, monkeypatch):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    busy_job = enqueue_pr_comment(queue)
    pool = ExecutorPool(
        queue,
        Policy(),
        RecordingDispatcher(),
        config=ExecutorConfig(
            workers=2,
            idle_sleep_seconds=0.01,
            heartbeat_interval_seconds=0.01,
            resize_poll_seconds=0.01,
        ),
    )
    releases: dict[str, threading.Event] = {}
    started: set[str] = set()
    state_lock = threading.Lock()

    def blocking_work(worker_id=None):
        assert worker_id is not None
        with state_lock:
            release = releases.setdefault(worker_id, threading.Event())
            started.add(worker_id)
        pool._set_worker_state(worker_id, "running", busy_job.id)
        while not release.wait(0.01):
            if pool.stop_event.is_set():
                return False
        return True

    monkeypatch.setattr(pool, "work_one", blocking_work)
    thread = threading.Thread(target=pool.run)
    thread.start()
    try:
        assert wait_until(lambda: len(started) == 2)
        original_workers = set(started)

        queue.resize_executor(4)
        assert wait_until(lambda: len(started) == 4)
        assert original_workers.issubset(started)
        assert thread.is_alive() is True

        queue.resize_executor(2)

        def draining_workers():
            with pool._worker_state_lock:
                return {
                    worker_id
                    for worker_id, (loop_state, active_job_id, _) in pool._worker_states.items()
                    if loop_state == "draining" and active_job_id == busy_job.id
                }

        assert wait_until(lambda: len(draining_workers()) == 2)
        retiring = draining_workers()
        assert retiring.isdisjoint(original_workers)
        for worker_id in retiring:
            releases[worker_id].set()

        def live_worker_ids():
            with queue.connect() as con:
                return {
                    row["worker_id"]
                    for row in con.execute(
                        "SELECT worker_id FROM worker_heartbeats WHERE executor_id=?",
                        (pool.executor_id,),
                    )
                }

        assert wait_until(lambda: live_worker_ids() == original_workers)
        assert queue.executor_worker_count() == 2
        assert pool.stop_event.is_set() is False
    finally:
        pool._request_shutdown()
        thread.join(timeout=5)
    assert thread.is_alive() is False


def test_resizing_while_paused_starts_workers_without_claiming(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    job = enqueue_pr_comment(queue)
    queue.pause_executor("capacity maintenance")
    dispatcher = RecordingDispatcher()
    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        dispatcher,
        github=FakeGitHub(assigned=True),
        config=ExecutorConfig(
            workers=1,
            idle_sleep_seconds=0.01,
            heartbeat_interval_seconds=0.01,
            resize_poll_seconds=0.01,
        ),
    )

    def paused_heartbeats():
        with queue.connect() as con:
            return con.execute(
                "SELECT count(*) count FROM worker_heartbeats "
                "WHERE executor_id=? AND loop_state='paused'",
                (pool.executor_id,),
            ).fetchone()["count"]

    thread = threading.Thread(target=pool.run)
    thread.start()
    try:
        assert wait_until(lambda: paused_heartbeats() == 1)
        queue.resize_executor(3)

        assert wait_until(lambda: paused_heartbeats() == 3)
        stored = queue.get(job.id)
        assert stored is not None
        assert stored.status == "pending"
        assert dispatcher.jobs == []
    finally:
        pool._request_shutdown()
        thread.join(timeout=5)
    assert thread.is_alive() is False


def test_repeated_resize_requests_converge_on_latest_desired_count(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    queue.pause_executor("capacity maintenance")
    pool = ExecutorPool(
        queue,
        Policy(),
        RecordingDispatcher(),
        config=ExecutorConfig(
            workers=2,
            idle_sleep_seconds=0.01,
            heartbeat_interval_seconds=0.01,
            resize_poll_seconds=0.01,
        ),
    )

    def live_capacity():
        with queue.connect() as con:
            rows = con.execute(
                "SELECT loop_state FROM worker_heartbeats WHERE executor_id=?",
                (pool.executor_id,),
            ).fetchall()
        return len(rows), sum(row["loop_state"] == "draining" for row in rows)

    thread = threading.Thread(target=pool.run)
    thread.start()
    try:
        assert wait_until(lambda: live_capacity() == (2, 0))
        queue.resize_executor(4)
        assert wait_until(lambda: live_capacity() == (4, 0))

        queue.resize_executor(1)
        queue.resize_executor(3)

        assert wait_until(
            lambda: queue.executor_worker_count() == 3
            and live_capacity() == (3, 0)
        )
    finally:
        pool._request_shutdown()
        thread.join(timeout=5)
    assert thread.is_alive() is False


def test_run_raises_when_worker_dies_unexpectedly(tmp_path):
    queue = JobQueue(tmp_path / "bridge.sqlite3")
    pool = ExecutorPool(
        queue,
        Policy(trusted_orgs={"gisce"}),
        RecordingDispatcher(),
        github=FakeGitHub(assigned=True),
        config=ExecutorConfig(run_once=True),
    )

    def crash(worker_id=None):
        raise RuntimeError("worker boom")

    pool.work_one = crash

    with pytest.raises(RuntimeError, match="executor worker terminated unexpectedly: .*worker boom"):
        pool.run()
