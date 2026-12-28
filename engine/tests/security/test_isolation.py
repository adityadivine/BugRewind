"""Security tests for M07 execution isolation and approval gates."""

from __future__ import annotations

from pathlib import Path
from unittest.mock import patch

import pytest
from pydantic import ValidationError

from bugrewind.execution import (
    ApprovalError,
    ExperimentApproval,
    ExperimentPlan,
    execute_approved_plan,
    verify_approval,
)
from bugrewind.isolation import (
    IsolationUnavailableError,
    ResourceLimits,
    build_hardened_container_command,
    require_container_runtime,
)


def _sample_plan() -> ExperimentPlan:
    return ExperimentPlan.create(
        repository_id="repo-1",
        test_id="rtest-1",
        source_revision="a" * 40,
        target_revision="b" * 40,
        command=["pytest", "test_auth.py"],
        container_image="python:3.12-slim",
    )


def test_approval_required_and_rejects_mutation(tmp_path: Path) -> None:
    plan = _sample_plan()
    approval = ExperimentApproval.approve(plan, approved_by="maintainer")

    verify_approval(plan, approval)

    with pytest.raises(ApprovalError):
        execute_approved_plan(plan, None, tmp_path)

    mutated = plan.model_copy(update={"command": ["pytest", "evil.py"]})
    with pytest.raises(ApprovalError):
        verify_approval(mutated, approval)


def test_rejects_non_human_approver() -> None:
    plan = _sample_plan()
    with pytest.raises(ValidationError):
        ExperimentApproval(
            approval_id="apr-ai",
            plan_id=plan.plan_id,
            plan_digest=plan.plan_digest,
            approver_kind="ai",  # type: ignore[arg-type]
            approved_by="langgraph-agent",
        )


def test_fail_closed_when_isolation_unavailable() -> None:
    with (
        patch("bugrewind.isolation.detect_container_runtime", return_value=None),
        pytest.raises(IsolationUnavailableError),
    ):
        require_container_runtime()


def test_container_command_enforces_hardening_flags(tmp_path: Path) -> None:
    argv = build_hardened_container_command(
        "docker",
        image="python:3.12-slim",
        workspace_dir=tmp_path,
        command=["pytest"],
        limits=ResourceLimits(cpus=1.0, memory_mb=256, pids_limit=64),
    )
    assert "--user" in argv and "65534:65534" in argv
    assert "--cap-drop=ALL" in argv
    assert "--security-opt=no-new-privileges" in argv
    assert "--network=none" in argv
    assert "--read-only" in argv
    assert "--privileged" not in argv
    assert not any("docker.sock" in arg for arg in argv)
