from __future__ import annotations

import errno
import json
import subprocess
import sys
from dataclasses import replace
from pathlib import Path

import pytest

from github_agent_bridge import monitor_alert


def make_config(tmp_path: Path) -> monitor_alert.AlertConfig:
    return monitor_alert.AlertConfig(
        bridge_bin="/tmp/github-agent-bridge",
        openclaw_bin="/tmp/openclaw",
        db="/tmp/bridge.sqlite3",
        policy="/tmp/policy.json",
        channel="telegram",
        target="43532269",
        state_dir=tmp_path,
        resend_seconds=900,
        auto_unlock_seconds=900,
        pending_warn_seconds=300,
        review_running_warn_seconds=600,
        work_running_warn_seconds=900,
        progress_warn_seconds=600,
        kill_stale_children=False,
        terminate_grace_seconds=1,
        proc_idle_seconds=240,
    )


def test_should_send_alert_throttles_only_a_matching_sent_alert(tmp_path):
    state_file = tmp_path / "monitor-alert.state"

    assert monitor_alert.should_send_alert(state_file, "boom", resend_seconds=900, now=1000) is True
    monitor_alert.save_state(state_file, "boom", 1000)
    assert monitor_alert.should_send_alert(state_file, "boom", resend_seconds=900, now=1500) is False
    assert monitor_alert.should_send_alert(state_file, "boom", resend_seconds=900, now=2001) is True


def test_send_alert_bounds_utf8_payload_and_keeps_capacity_warning(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    sent = []
    warning = "- [monitor.database_filesystem_low] database filesystem low space: 1.9 GiB available"
    output = f"ALERT github-agent-bridge\n{warning}\n- running detail: " + "🔥" * 50_000

    def fake_run(args, *, check):
        assert check is True
        # Exercise the actual subprocess boundary without calling OpenClaw.
        payload = args[args.index("--message") + 1]
        subprocess.run([sys.executable, "-c", "pass", payload], check=True)
        sent.append(payload)

    monkeypatch.setattr(monitor_alert, "_run", fake_run)
    monitor_alert.send_alert(config, output, "")

    assert len(sent) == 1
    assert warning in sent[0]
    assert len(sent[0].encode("utf-8")) <= 3500
    assert "journalctl --user -u github-agent-bridge-monitor.service" in sent[0]
    assert "\ufffd" not in sent[0]


def test_main_retries_a_failed_send_without_throttling(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    attempts = []

    def send_alert(config, output, unlock_output):
        attempts.append(output)
        if len(attempts) == 1:
            raise OSError(errno.E2BIG, "Argument list too long")

    monkeypatch.setattr(monitor_alert.AlertConfig, "from_env", lambda: config)
    monkeypatch.setattr(
        monitor_alert,
        "run_monitor",
        lambda config: subprocess.CompletedProcess([], 2, "database filesystem low space\n"),
    )
    monkeypatch.setattr(monitor_alert, "maybe_unlock_stale", lambda config, output: "")
    monkeypatch.setattr(monitor_alert, "send_alert", send_alert)

    with pytest.raises(OSError, match="Argument list too long"):
        monitor_alert.main()

    assert not config.state_file.exists()
    assert monitor_alert.main() == 2  # retry succeeds
    assert monitor_alert.main() == 2  # subsequent notification is throttled
    assert len(attempts) == 2


def test_main_throttles_changing_low_space_readings_by_stable_alert_identity(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    readings = iter(("2.6 GiB", "2.5 GiB"))
    sent = []

    def run_monitor(config):
        available = next(readings)
        message = f"database filesystem low space: {available} available"
        payload = {
            "ok": False,
            "alerts": [message],
            "metrics": {
                "database_filesystem": {
                    "available_bytes": 1,
                    "available_percent": 1.0,
                },
                "alert_codes": ["monitor.database_filesystem_low"],
                "alert_details": [{
                    "code": "monitor.database_filesystem_low",
                    "message": message,
                    "fingerprint": "monitor.database_filesystem_low",
                }],
            },
        }
        return subprocess.CompletedProcess([], 2, json.dumps(payload))

    monkeypatch.setattr(monitor_alert.AlertConfig, "from_env", lambda: config)
    monkeypatch.setattr(monitor_alert, "run_monitor", run_monitor)
    monkeypatch.setattr(monitor_alert, "maybe_unlock_stale", lambda config, output: "")
    monkeypatch.setattr(
        monitor_alert,
        "send_alert",
        lambda config, output, unlock: sent.append(output),
    )

    assert monitor_alert.main() == 2
    assert monitor_alert.main() == 2
    assert len(sent) == 1
    assert "2.6 GiB available" in sent[0]


def test_alert_config_defaults_to_bridge_beside_user_entrypoint(tmp_path, monkeypatch):
    monitor_bin = tmp_path / ".local/bin/github-agent-bridge-monitor-alert"
    monkeypatch.setattr(sys, "argv", ["github-agent-bridge-monitor-alert"])
    monkeypatch.setattr(monitor_alert.shutil, "which", lambda executable: str(monitor_bin))

    config = monitor_alert.AlertConfig.from_env({
        "GITHUB_AGENT_BRIDGE_STATE_DIR": str(tmp_path),
    })

    assert config.bridge_bin == str(monitor_bin.with_name("github-agent-bridge"))


def test_alert_config_defaults_to_bridge_beside_virtualenv_entrypoint(tmp_path, monkeypatch):
    monitor_bin = tmp_path / ".venv/bin/github-agent-bridge-monitor-alert"
    monkeypatch.setattr(sys, "argv", [str(monitor_bin)])
    monkeypatch.setattr(monitor_alert.shutil, "which", lambda executable: None)

    config = monitor_alert.AlertConfig.from_env({
        "GITHUB_AGENT_BRIDGE_STATE_DIR": str(tmp_path),
    })

    assert config.bridge_bin == str(monitor_bin.with_name("github-agent-bridge"))


def test_alert_config_explicit_bridge_bin_overrides_entrypoint_resolution(tmp_path, monkeypatch):
    def fail_default():
        raise AssertionError("default resolution must not run for an explicit override")

    monkeypatch.setattr(monitor_alert, "_default_bridge_bin", fail_default)

    config = monitor_alert.AlertConfig.from_env({
        "GITHUB_AGENT_BRIDGE_STATE_DIR": str(tmp_path),
        "GITHUB_AGENT_BRIDGE_BIN": "/opt/github-agent-bridge",
    })

    assert config.bridge_bin == "/opt/github-agent-bridge"


def test_main_propagates_monitor_failure_after_sending_alert(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    sent = []
    monkeypatch.setattr(monitor_alert.AlertConfig, "from_env", lambda: config)
    monkeypatch.setattr(
        monitor_alert,
        "run_monitor",
        lambda config: subprocess.CompletedProcess([], 2, "invalid monitor arguments\n"),
    )
    monkeypatch.setattr(monitor_alert, "maybe_unlock_stale", lambda config, output: "")
    monkeypatch.setattr(monitor_alert, "should_send_alert", lambda *args, **kwargs: True)
    monkeypatch.setattr(monitor_alert, "send_alert", lambda config, output, unlock: sent.append(output))

    assert monitor_alert.main() == 2
    assert sent == ["invalid monitor arguments\n"]


def test_main_sends_due_alert_when_resend_state_write_fails(tmp_path, monkeypatch, capsys):
    config = make_config(tmp_path)
    sent = []
    monkeypatch.setattr(monitor_alert.AlertConfig, "from_env", lambda: config)
    monkeypatch.setattr(
        monitor_alert,
        "run_monitor",
        lambda config: subprocess.CompletedProcess([], 2, "database filesystem low space\n"),
    )
    monkeypatch.setattr(monitor_alert, "maybe_unlock_stale", lambda config, output: "")
    monkeypatch.setattr(
        monitor_alert,
        "save_state",
        lambda *args, **kwargs: (_ for _ in ()).throw(OSError(errno.ENOSPC, "No space left on device")),
    )
    monkeypatch.setattr(monitor_alert, "send_alert", lambda config, output, unlock: sent.append(output))

    assert monitor_alert.main() == 2
    assert sent == ["database filesystem low space\n"]
    assert "failed to save monitor alert resend state" in capsys.readouterr().err


def test_main_sends_due_alert_when_state_directory_creation_fails(tmp_path, monkeypatch, capsys):
    config = make_config(tmp_path / "missing-state-dir")
    sent = []
    monitor_calls = []
    original_mkdir = type(config.state_dir).mkdir

    def fail_state_directory_mkdir(path, *args, **kwargs):
        if path == config.state_dir:
            raise OSError(errno.ENOSPC, "No space left on device")
        return original_mkdir(path, *args, **kwargs)

    def run_monitor(config):
        monitor_calls.append(config)
        return subprocess.CompletedProcess([], 2, "database filesystem low space\n")

    monkeypatch.setattr(monitor_alert.AlertConfig, "from_env", lambda: config)
    monkeypatch.setattr(type(config.state_dir), "mkdir", fail_state_directory_mkdir)
    monkeypatch.setattr(monitor_alert, "run_monitor", run_monitor)
    monkeypatch.setattr(monitor_alert, "maybe_unlock_stale", lambda config, output: "")
    monkeypatch.setattr(monitor_alert, "send_alert", lambda config, output, unlock: sent.append(output))

    assert monitor_alert.main() == 2
    assert monitor_calls == [config]
    assert sent == ["database filesystem low space\n"]
    assert "failed to save monitor alert resend state" in capsys.readouterr().err


def test_main_sends_due_alert_when_resend_state_read_fails(tmp_path, monkeypatch, capsys):
    config = make_config(tmp_path)
    sent = []
    monkeypatch.setattr(monitor_alert.AlertConfig, "from_env", lambda: config)
    monkeypatch.setattr(
        monitor_alert,
        "run_monitor",
        lambda config: subprocess.CompletedProcess([], 2, "database filesystem low space\n"),
    )
    monkeypatch.setattr(monitor_alert, "maybe_unlock_stale", lambda config, output: "")
    monkeypatch.setattr(
        monitor_alert,
        "load_state",
        lambda path: (_ for _ in ()).throw(OSError(errno.EIO, "Input/output error")),
    )
    monkeypatch.setattr(monitor_alert, "send_alert", lambda config, output, unlock: sent.append(output))

    assert monitor_alert.main() == 2
    assert sent == ["database filesystem low space\n"]
    assert "failed to load monitor alert resend state" in capsys.readouterr().err


def test_main_sends_due_alert_when_resend_state_is_malformed(tmp_path, monkeypatch, capsys):
    config = make_config(tmp_path)
    config.state_file.write_text("LAST_HASH=abc\n", encoding="utf-8")
    sent = []
    monkeypatch.setattr(monitor_alert.AlertConfig, "from_env", lambda: config)
    monkeypatch.setattr(
        monitor_alert,
        "run_monitor",
        lambda config: subprocess.CompletedProcess([], 2, "database filesystem low space\n"),
    )
    monkeypatch.setattr(monitor_alert, "maybe_unlock_stale", lambda config, output: "")
    monkeypatch.setattr(monitor_alert, "send_alert", lambda config, output, unlock: sent.append(output))

    assert monitor_alert.main() == 2
    assert sent == ["database filesystem low space\n"]
    assert "failed to load monitor alert resend state" in capsys.readouterr().err


def test_main_sends_low_space_alert_when_stale_job_reconciliation_fails(tmp_path, monkeypatch, capsys):
    config = replace(make_config(tmp_path), kill_stale_children=True)
    payload = {
        "ok": False,
        "alerts": [
            "database filesystem low space: 2.6 GiB available",
            "running job 7 owner/repo#1 age 1200s > 900s",
        ],
        "metrics": {
            "database_filesystem": {
                "available_bytes": 2791728742,
                "available_percent": 0.9,
            },
            "alert_codes": [
                "monitor.database_filesystem_low",
                "monitor.running_stale",
            ],
            "running_jobs": [],
        },
    }
    sent = []
    monkeypatch.setattr(monitor_alert.AlertConfig, "from_env", lambda: config)
    monkeypatch.setattr(
        monitor_alert,
        "run_monitor",
        lambda config: subprocess.CompletedProcess([], 2, json.dumps(payload)),
    )
    monkeypatch.setattr(monitor_alert, "get_main_pid", lambda unit="github-agent-bridge.service": "123")
    monkeypatch.setattr(monitor_alert, "has_child_processes", lambda pid: True)
    monkeypatch.setattr(
        monitor_alert,
        "sample_executor_activity",
        lambda *args, **kwargs: (_ for _ in ()).throw(OSError(errno.ENOSPC, "No space left on device")),
    )
    monkeypatch.setattr(
        monitor_alert,
        "send_alert",
        lambda config, output, unlock: sent.append((output, unlock)),
    )

    assert monitor_alert.main() == 2
    assert len(sent) == 1
    assert "database filesystem low space" in sent[0][0]
    assert "failed to reconcile stale jobs" in sent[0][1]
    assert "failed to reconcile stale jobs" in capsys.readouterr().err


def test_main_propagates_throttled_monitor_failure(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    monkeypatch.setattr(monitor_alert.AlertConfig, "from_env", lambda: config)
    monkeypatch.setattr(
        monitor_alert,
        "run_monitor",
        lambda config: subprocess.CompletedProcess([], 3, "still failing\n"),
    )
    monkeypatch.setattr(monitor_alert, "maybe_unlock_stale", lambda config, output: "")
    monkeypatch.setattr(monitor_alert, "should_send_alert", lambda *args, **kwargs: False)
    monkeypatch.setattr(
        monitor_alert,
        "send_alert",
        lambda *args, **kwargs: (_ for _ in ()).throw(AssertionError("alert is throttled")),
    )

    assert monitor_alert.main() == 3


def test_alert_config_passes_slo_thresholds_from_environment(tmp_path, monkeypatch):
    config = monitor_alert.AlertConfig.from_env({
        "GITHUB_AGENT_BRIDGE_STATE_DIR": str(tmp_path),
        "GITHUB_AGENT_BRIDGE_SLO_WINDOW": "24h",
        "GITHUB_AGENT_BRIDGE_SLO_MIN_SAMPLES": "30",
        "GITHUB_AGENT_BRIDGE_SLO_BREACH_OBSERVATIONS": "4",
        "GITHUB_AGENT_BRIDGE_SLO_RECOVERY_OBSERVATIONS": "2",
        "GITHUB_AGENT_BRIDGE_SLO_RECOVERY_RATIO": "0.8",
        "GITHUB_AGENT_BRIDGE_SLO_QUEUE_TO_CLAIM_P90_SECONDS": "45",
        "GITHUB_AGENT_BRIDGE_SLO_CLAIM_TO_FIRST_OUTPUT_P90_SECONDS": "90",
        "GITHUB_AGENT_BRIDGE_SLO_CLAIM_TO_DONE_P90_SECONDS": "1800",
        "GITHUB_AGENT_BRIDGE_SLO_BLOCKED_RATE_PERCENT": "5",
        "GITHUB_AGENT_BRIDGE_SLO_RETRY_RATE_PERCENT": "12.5",
    })
    calls = []
    monkeypatch.setattr(
        monitor_alert,
        "_run",
        lambda args, check=False: calls.append(args) or type("Proc", (), {"stdout": "", "returncode": 0})(),
    )

    monitor_alert.run_monitor(config)

    args = calls[0]
    assert args[args.index("--slo-window") + 1] == "24h"
    assert args[args.index("--slo-min-samples") + 1] == "30"
    assert args[args.index("--slo-queue-to-claim-p90-seconds") + 1] == "45.0"
    assert args[args.index("--slo-blocked-rate-percent") + 1] == "5.0"
    assert args[args.index("--slo-retry-rate-percent") + 1] == "12.5"


def test_alert_config_passes_database_filesystem_thresholds_from_environment(tmp_path, monkeypatch):
    config = monitor_alert.AlertConfig.from_env({
        "GITHUB_AGENT_BRIDGE_STATE_DIR": str(tmp_path),
        "GITHUB_AGENT_BRIDGE_DATABASE_FREE_WARN_BYTES": "1073741824",
        "GITHUB_AGENT_BRIDGE_DATABASE_FREE_WARN_PERCENT": "7.5",
    })
    calls = []
    monkeypatch.setattr(
        monitor_alert,
        "_run",
        lambda args, check=False: calls.append(args) or type("Proc", (), {"stdout": "", "returncode": 0})(),
    )

    monitor_alert.run_monitor(config)

    args = calls[0]
    assert args[args.index("--database-free-warn-bytes") + 1] == "1073741824"
    assert args[args.index("--database-free-warn-percent") + 1] == "7.5"


def test_load_state_accepts_legacy_shell_format(tmp_path):
    state_file = tmp_path / "monitor-alert.state"
    state_file.write_text("LAST_HASH='abc'\nLAST_TS=123\n", encoding="utf-8")

    assert monitor_alert.load_state(state_file) == ("abc", 123)


def test_maybe_unlock_stale_blocks_when_executor_has_no_children(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    calls = []
    monkeypatch.setattr(monitor_alert, "get_main_pid", lambda unit="github-agent-bridge.service": "123")
    monkeypatch.setattr(monitor_alert, "has_child_processes", lambda pid: False)

    def fake_run(args, check=False):
        calls.append(args)
        return type("Proc", (), {"stdout": '{"blocked":[7],"count":1}\n'})()

    monkeypatch.setattr(monitor_alert, "_run", fake_run)

    output = monitor_alert.maybe_unlock_stale(config, "running job 7 owner/repo#1 age 1200s > 900s")

    assert output == '{"blocked":[7],"count":1}\n'
    assert "block-running" in calls[0]
    assert calls[0][-2:] == ["--job-id", "7"]


def test_maybe_unlock_stale_blocks_no_child_running_detail_ids(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    calls = []
    monkeypatch.setattr(monitor_alert, "get_main_pid", lambda unit="github-agent-bridge.service": "123")
    monkeypatch.setattr(monitor_alert, "has_child_processes", lambda pid: False)

    def fake_run(args, check=False):
        calls.append(args)
        return type("Proc", (), {"stdout": '{"blocked":[568,570],"count":2}' + "\n"})()

    monkeypatch.setattr(monitor_alert, "_run", fake_run)

    output = monitor_alert.maybe_unlock_stale(
        config,
        "\n".join(
            [
                "running jobs exist but executor has no child process",
                "- running detail: job=568 key=owner/repo#1 age=1200s",
                "- running detail: job=570 key=owner/repo#2 age=1200s",
            ]
        ),
    )

    assert output == '{"blocked":[568,570],"count":2}\n'
    assert "block-running" in calls[0]
    assert calls[0][-4:] == ["--job-id", "568", "--job-id", "570"]


def test_maybe_unlock_stale_uses_no_child_alert_code_for_detail_ids(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    calls = []
    monkeypatch.setattr(monitor_alert, "get_main_pid", lambda unit="github-agent-bridge.service": "123")
    monkeypatch.setattr(monitor_alert, "has_child_processes", lambda pid: False)

    def fake_run(args, check=False):
        calls.append(args)
        return type("Proc", (), {"stdout": '{"blocked":[568],"count":1}\n'})()

    monkeypatch.setattr(monitor_alert, "_run", fake_run)

    output = monitor_alert.maybe_unlock_stale(
        config,
        "\n".join(
            [
                "- [monitor.running_no_executor_child] executor has no available worker child",
                "- running detail: job=568 key=owner/repo#1 age=1200s",
            ]
        ),
    )

    assert output == '{"blocked":[568],"count":1}\n'
    assert "block-running" in calls[0]
    assert calls[0][-2:] == ["--job-id", "568"]


def test_maybe_unlock_stale_kills_children_and_blocks_jobs_when_enabled(tmp_path, monkeypatch):
    base = make_config(tmp_path)
    config = monitor_alert.AlertConfig(
        bridge_bin=base.bridge_bin,
        openclaw_bin=base.openclaw_bin,
        db=base.db,
        policy=base.policy,
        channel=base.channel,
        target=base.target,
        state_dir=base.state_dir,
        resend_seconds=base.resend_seconds,
        auto_unlock_seconds=base.auto_unlock_seconds,
        pending_warn_seconds=base.pending_warn_seconds,
        review_running_warn_seconds=base.review_running_warn_seconds,
        work_running_warn_seconds=base.work_running_warn_seconds,
        progress_warn_seconds=base.progress_warn_seconds,
        kill_stale_children=True,
        terminate_grace_seconds=base.terminate_grace_seconds,
        proc_idle_seconds=base.proc_idle_seconds,
    )
    monkeypatch.setattr(monitor_alert, "get_main_pid", lambda unit="github-agent-bridge.service": "123")
    monkeypatch.setattr(monitor_alert, "has_child_processes", lambda pid: True)
    monkeypatch.setattr(monitor_alert, "child_pids", lambda pid: [456])
    monkeypatch.setattr(monitor_alert, "sample_executor_activity", lambda config, main_pid=None, now=None: "proc sample\n")
    monkeypatch.setattr(monitor_alert, "load_proc_state", lambda path: {"active_since_last_sample": False, "idle_seconds": 300})
    monkeypatch.setattr(monitor_alert, "terminate_process_group", lambda pid, grace: f"pid {pid}: killed")

    def fake_run(args, check=False):
        return type("Proc", (), {"stdout": "{\"blocked\":[7],\"count\":1}\n"})()

    monkeypatch.setattr(monitor_alert, "_run", fake_run)

    output = monitor_alert.maybe_unlock_stale(config, "running job 7 owner/repo#1 age 1200s > 900s")

    assert "pid 456: killed" in output
    assert '{"blocked":[7],"count":1}' in output
    assert "requeued" not in output


def test_maybe_unlock_stale_blocks_jobs_when_executor_is_inactive(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    calls = []
    monkeypatch.setattr(monitor_alert, "get_main_pid", lambda unit="github-agent-bridge.service": "0")

    def fake_run(args, check=False):
        calls.append(args)
        return type("Proc", (), {"stdout": '{"blocked":[7],"count":1}\n'})()

    monkeypatch.setattr(monitor_alert, "_run", fake_run)

    output = monitor_alert.maybe_unlock_stale(config, "running job 7 owner/repo#1 age 1200s > 900s")

    assert output == '{"blocked":[7],"count":1}\n'
    assert "block-running" in calls[0]
    assert "unlock-stale" not in calls[0]


def test_process_mismatch_restarts_complete_executor_cgroup_and_blocks_without_age_gate(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    calls = []
    monkeypatch.setattr(monitor_alert, "get_main_pid", lambda unit="github-agent-bridge.service": "123")

    def fake_run(args, check=False):
        calls.append(args)
        if "restart" in args:
            return type("Proc", (), {"stdout": "", "returncode": 0})()
        return type("Proc", (), {"stdout": '{"blocked":[7],"count":1}\n', "returncode": 0})()

    monkeypatch.setattr(monitor_alert, "_run", fake_run)
    output = monitor_alert.maybe_unlock_stale(
        config,
        "\n".join(
            [
                "- [monitor.running_process_mismatch] running job 7 process ownership mismatch: PID 456 is dead",
                "- running detail: job=7 key=owner/repo#1",
            ]
        ),
    )

    assert calls[0] == ["systemctl", "--user", "restart", "github-agent-bridge.service"]
    assert "block-running" in calls[1]
    assert calls[1][calls[1].index("--older-than") + 1] == "0"
    assert "executor cgroup restart rc=0" in output
    assert '"blocked":[7]' in output


def test_sample_executor_activity_tracks_all_executor_children(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    monkeypatch.setattr(monitor_alert, "has_child_processes", lambda pid: True)
    monkeypatch.setattr(monitor_alert, "child_pids", lambda pid: [456, 789] if str(pid) == "123" else [])
    monkeypatch.setattr(monitor_alert, "process_exists", lambda pid: True)
    monkeypatch.setattr(monitor_alert, "proc_cmd", lambda pid: f"cmd {pid}")
    monkeypatch.setattr(monitor_alert, "proc_cpu_ticks", lambda pid: {456: 10, 789: 20}[pid])
    monkeypatch.setattr(monitor_alert, "proc_io_bytes", lambda pid: {456: 100, 789: 200}[pid])

    output = monitor_alert.sample_executor_activity(config, main_pid="123", now=1000)

    state = monitor_alert.load_proc_state(config.proc_state_file)
    assert output == "proc sample: root_pids=456,789 active=True cpu_ticks=30 io_bytes=300\n"
    assert state["root_pids"] == [456, 789]
    assert state["pids"] == [456, 789]


def test_process_sample_active_detects_second_child_activity():
    previous = {
        "root_pids": [456, 789],
        "pids": [456, 789],
        "cpu_ticks": 30,
        "io_bytes": 300,
    }
    current = {
        "root_pids": [456, 789],
        "pids": [456, 789],
        "cpu_ticks": 31,
        "io_bytes": 300,
    }

    assert monitor_alert.process_sample_active(previous, current) is True


def test_process_sample_active_accepts_legacy_single_root_state():
    previous = {
        "root_pid": 456,
        "pids": [456],
        "cpu_ticks": 30,
        "io_bytes": 300,
    }
    current = {
        "root_pids": [456],
        "pids": [456],
        "cpu_ticks": 30,
        "io_bytes": 300,
    }

    assert monitor_alert.process_sample_active(previous, current) is False


def test_maybe_unlock_stale_does_not_kill_active_child(tmp_path, monkeypatch):
    base = make_config(tmp_path)
    config = monitor_alert.AlertConfig(
        bridge_bin=base.bridge_bin,
        openclaw_bin=base.openclaw_bin,
        db=base.db,
        policy=base.policy,
        channel=base.channel,
        target=base.target,
        state_dir=base.state_dir,
        resend_seconds=base.resend_seconds,
        auto_unlock_seconds=base.auto_unlock_seconds,
        pending_warn_seconds=base.pending_warn_seconds,
        review_running_warn_seconds=base.review_running_warn_seconds,
        work_running_warn_seconds=base.work_running_warn_seconds,
        progress_warn_seconds=base.progress_warn_seconds,
        kill_stale_children=True,
        terminate_grace_seconds=base.terminate_grace_seconds,
        proc_idle_seconds=240,
    )
    monkeypatch.setattr(monitor_alert, "get_main_pid", lambda unit="github-agent-bridge.service": "123")
    monkeypatch.setattr(monitor_alert, "has_child_processes", lambda pid: True)
    monkeypatch.setattr(monitor_alert, "sample_executor_activity", lambda config, main_pid=None, now=None: "proc sample\n")
    monkeypatch.setattr(monitor_alert, "load_proc_state", lambda path: {"active_since_last_sample": True, "idle_seconds": 0})

    output = monitor_alert.maybe_unlock_stale(config, "running job 7 owner/repo#1 age 1200s > 900s")

    assert output == "proc sample\n"


def test_maybe_unlock_stale_skips_child_kill_when_disabled(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    monkeypatch.setattr(monitor_alert, "get_main_pid", lambda unit="github-agent-bridge.service": "123")
    monkeypatch.setattr(monitor_alert, "has_child_processes", lambda pid: True)

    output = monitor_alert.maybe_unlock_stale(config, "running job 7 owner/repo#1 age 1200s > 900s")

    assert output == ""


def test_maybe_unlock_stale_skips_without_running_job_message(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    called = False

    def fail(*args, **kwargs):
        nonlocal called
        called = True
        raise AssertionError("unlock should not run")

    monkeypatch.setattr(monitor_alert, "_run", fail)

    output = monitor_alert.maybe_unlock_stale(config, "pending queue oldest age 999s > 300s")

    assert output == ""
    assert called is False


def test_maybe_unlock_stale_skips_running_detail_without_stalled_alert(tmp_path, monkeypatch):
    config = make_config(tmp_path)
    called = False

    def fail(*args, **kwargs):
        nonlocal called
        called = True
        raise AssertionError("unlock should not run")

    monkeypatch.setattr(monitor_alert, "_run", fail)

    output = monitor_alert.maybe_unlock_stale(config, "- running detail: job=7 key=owner/repo#1 age=1200s semantic=claimed/10s")

    assert output == ""
    assert called is False
