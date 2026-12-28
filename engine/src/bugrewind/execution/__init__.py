"""Immutable experiment plans, human approval verification, and fail-closed execution."""

from __future__ import annotations

import subprocess
from datetime import UTC, datetime
from pathlib import Path
from typing import Literal

from pydantic import Field

from bugrewind.contracts import ContractModel, content_digest
from bugrewind.isolation import (
    ContainerRuntime,
    ResourceLimits,
    build_hardened_container_command,
    require_container_runtime,
)

AdaptationMode = Literal["EXACT", "MECHANICAL_ADAPTATION", "ASSISTED_ADAPTATION"]
ApproverKind = Literal["human"]


class ApprovalError(PermissionError):
    """Raised when an experiment lacks valid human approval for its exact digest."""


class ExperimentPlan(ContractModel):
    """Immutable, digest-verified experiment execution plan."""

    plan_id: str
    repository_id: str
    test_id: str
    source_revision: str
    target_revision: str
    adaptation_mode: AdaptationMode = "EXACT"
    adaptation_digest: str | None = None
    command: list[str]
    container_image: str
    environment: dict[str, str] = Field(default_factory=dict)
    network_policy: Literal["none"] = "none"
    filesystem_policy: str = "workspace_ro_tmpfs"
    resource_limits: ResourceLimits = Field(default_factory=ResourceLimits)
    plan_digest: str

    @classmethod
    def create(
        cls,
        *,
        repository_id: str,
        test_id: str,
        source_revision: str,
        target_revision: str,
        command: list[str],
        container_image: str,
        adaptation_mode: AdaptationMode = "EXACT",
        adaptation_digest: str | None = None,
        environment: dict[str, str] | None = None,
        resource_limits: ResourceLimits | None = None,
    ) -> ExperimentPlan:
        limits = resource_limits or ResourceLimits()
        env = dict(sorted((environment or {}).items()))
        digest_payload = {
            "repository_id": repository_id,
            "test_id": test_id,
            "source_revision": source_revision,
            "target_revision": target_revision,
            "adaptation_mode": adaptation_mode,
            "adaptation_digest": adaptation_digest,
            "command": command,
            "container_image": container_image,
            "environment": env,
            "network_policy": "none",
            "filesystem_policy": "workspace_ro_tmpfs",
            "resource_limits": limits.model_dump(),
        }
        digest = content_digest(digest_payload)
        return cls(
            plan_id=f"exp-{digest[:12]}",
            repository_id=repository_id,
            test_id=test_id,
            source_revision=source_revision,
            target_revision=target_revision,
            adaptation_mode=adaptation_mode,
            adaptation_digest=adaptation_digest,
            command=list(command),
            container_image=container_image,
            environment=env,
            resource_limits=limits,
            plan_digest=digest,
        )

    def recompute_digest(self) -> str:
        payload = self.model_dump(exclude={"schema_version", "plan_id", "plan_digest"})
        return content_digest(payload)


class ExperimentApproval(ContractModel):
    """Explicit human approval record bound strictly to a single plan_digest."""

    approval_id: str
    plan_id: str
    plan_digest: str
    approver_kind: ApproverKind = "human"
    approved_by: str
    approved_at: str = Field(
        default_factory=lambda: datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    )

    @classmethod
    def approve(cls, plan: ExperimentPlan, *, approved_by: str) -> ExperimentApproval:
        if not approved_by.strip():
            raise ApprovalError("approver identity is required.")
        digest = content_digest({"plan_id": plan.plan_id, "plan_digest": plan.plan_digest})
        return cls(
            approval_id=f"apr-{digest[:12]}",
            plan_id=plan.plan_id,
            plan_digest=plan.plan_digest,
            approver_kind="human",
            approved_by=approved_by.strip(),
        )


def verify_approval(plan: ExperimentPlan, approval: ExperimentApproval | None) -> None:
    """Enforce that a valid human approval matches the plan's exact recomputed digest."""
    if approval is None:
        raise ApprovalError("Execution rejected: experiment plan has no approval.")
    if approval.approver_kind != "human":
        raise ApprovalError("Execution rejected: only human approval is permitted.")
    expected = plan.recompute_digest()
    if plan.plan_digest != expected:
        raise ApprovalError("Execution rejected: plan content was mutated after digest creation.")
    if approval.plan_id != plan.plan_id or approval.plan_digest != expected:
        raise ApprovalError("Execution rejected: approval digest does not match experiment plan.")


def execute_approved_plan(
    plan: ExperimentPlan,
    approval: ExperimentApproval | None,
    workspace_dir: Path,
    *,
    preferred_runtime: ContainerRuntime | None = None,
) -> subprocess.CompletedProcess[str]:
    """Execute an approved plan inside a hardened container; never falls back to host."""
    verify_approval(plan, approval)
    runtime = require_container_runtime(preferred_runtime)
    argv = build_hardened_container_command(
        runtime,
        image=plan.container_image,
        workspace_dir=workspace_dir,
        command=plan.command,
        limits=plan.resource_limits,
        network_policy=plan.network_policy,
        environment=plan.environment,
    )
    return subprocess.run(
        argv,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=plan.resource_limits.timeout_seconds,
        check=False,
    )
