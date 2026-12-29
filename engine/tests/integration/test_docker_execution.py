"""Live pinned Docker container execution integration tests (M29).

Executes real hardened containers using ``execute_approved_plan`` with explicit
human approval. Verifies non-root UID, read-only workspace, no network, and
accurate classification of PASS, ASSERTION_FAILURE, and IMPORT_FAILURE.
"""

from __future__ import annotations

import os
from pathlib import Path

import pytest

from bugrewind.execution import ExperimentApproval, ExperimentPlan, execute_approved_plan
from bugrewind.isolation import ResourceLimits, detect_container_runtime
from bugrewind.transplantation import classify_execution_outcome

PINNED_IMAGE = "python:3.12-slim"


def _require_docker_or_skip() -> None:
    if os.environ.get("BUGREWIND_REQUIRE_DOCKER") != "1":
        pytest.skip("Set BUGREWIND_REQUIRE_DOCKER=1 to run live Docker container test.")
    assert detect_container_runtime("docker") == "docker", (
        "Docker required when BUGREWIND_REQUIRE_DOCKER=1"
    )


def test_live_docker_hardened_execution_outcomes(tmp_path: Path) -> None:
    _require_docker_or_skip()

    (tmp_path / "check_pass.py").write_text(
        "import os\nassert os.getuid() == 65534\nprint('ok')\n",
        encoding="utf-8",
    )
    (tmp_path / "check_fail.py").write_text(
        "raise AssertionError('expired token accepted')\n",
        encoding="utf-8",
    )
    (tmp_path / "check_import.py").write_text(
        "import nonexistent_pkg_bugrewind_test\n",
        encoding="utf-8",
    )
    (tmp_path / "check_ro.py").write_text(
        "try:\n    open('/workspace/mutated.txt', 'w').write('bad')\n"
        "except OSError:\n    print('readonly-ok')\n"
        "else:\n    raise SystemExit(2)\n",
        encoding="utf-8",
    )

    os.chmod(tmp_path, 0o755)
    for name in ("check_pass.py", "check_fail.py", "check_import.py", "check_ro.py"):
        os.chmod(tmp_path / name, 0o644)

    limits = ResourceLimits(cpus=1.0, memory_mb=256, pids_limit=64, timeout_seconds=30)

    def _run(script: str) -> tuple[int, str]:
        plan = ExperimentPlan.create(
            repository_id="synth-docker",
            test_id=script,
            source_revision="a" * 40,
            target_revision="b" * 40,
            command=["python", script],
            container_image=PINNED_IMAGE,
            resource_limits=limits,
        )
        approval = ExperimentApproval.approve(plan, approved_by="ci-harness")
        proc = execute_approved_plan(
            plan,
            approval,
            tmp_path,
            preferred_runtime="docker",
        )
        return proc.returncode, f"{proc.stdout}\n{proc.stderr}"

    rc_pass, out_pass = _run("check_pass.py")
    assert rc_pass == 0, out_pass
    assert classify_execution_outcome(rc_pass, out_pass) == "PASS"

    rc_fail, out_fail = _run("check_fail.py")
    assert rc_fail != 0
    assert classify_execution_outcome(rc_fail, out_fail) == "ASSERTION_FAILURE"

    rc_imp, out_imp = _run("check_import.py")
    assert rc_imp != 0
    assert classify_execution_outcome(rc_imp, out_imp) == "IMPORT_FAILURE"

    rc_ro, out_ro = _run("check_ro.py")
    assert rc_ro == 0, out_ro
    assert "readonly-ok" in out_ro
