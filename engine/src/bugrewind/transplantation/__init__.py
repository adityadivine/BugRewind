"""Regression test transplantation, structured outcomes, and baseline/repair validation."""

from __future__ import annotations

import difflib
import re
from typing import Literal

from pydantic import Field

from bugrewind.contracts import ContractModel, EpistemicCategory, content_digest
from bugrewind.execution import AdaptationMode
from bugrewind.reconstruction import ReconstructionArtifact

ExecutionOutcome = Literal[
    "PASS",
    "ASSERTION_FAILURE",
    "COLLECTION_FAILURE",
    "IMPORT_FAILURE",
    "FIXTURE_FAILURE",
    "SETUP_FAILURE",
    "TEARDOWN_FAILURE",
    "MISSING_API",
    "DEPENDENCY_FAILURE",
    "FRAMEWORK_FAILURE",
    "TIMEOUT",
    "RESOURCE_LIMIT",
    "INFRASTRUCTURE_FAILURE",
    "SKIPPED",
    "EXPECTED_FAILURE",
    "UNEXPECTED_PASS",
    "FLAKY",
    "CANCELLED",
    "NOT_EXECUTED",
    "UNKNOWN",
]


class AdaptationRecord(ContractModel):
    """Records exact diff and provenance for any adapted transplanted test."""

    adaptation_id: str
    original_test_id: str
    original_digest: str
    adapted_digest: str
    mode: AdaptationMode
    diff_text: str
    approved: bool = False
    applied_mappings: list[str] = Field(default_factory=list)


class TransplantationPlan(ContractModel):
    """Plan transplanting a reconstructed test from source revision into target revision."""

    plan_id: str
    repository_id: str
    original_test_id: str
    source_revision: str
    target_revision: str
    mode: AdaptationMode
    target_source: str
    adaptation: AdaptationRecord | None = None
    epistemic_category: EpistemicCategory = EpistemicCategory.DETERMINISTIC_FINDING


class ExperimentResultRecord(ContractModel):
    """Structured outcome from executing a transplanted test against a target revision."""

    result_id: str
    experiment_plan_id: str
    test_id: str
    target_revision: str
    exit_code: int | None
    outcome: ExecutionOutcome
    failure_signature: str | None = None
    raw_output_digest: str
    epistemic_category: EpistemicCategory = EpistemicCategory.EXPERIMENTAL_FINDING
    notes: list[str] = Field(default_factory=list)


class BaselineValidationSummary(ContractModel):
    """Summary of running the regression test on affected vs. fixed reference revisions."""

    test_id: str
    affected_outcome: ExecutionOutcome
    fixed_outcome: ExecutionOutcome
    validated: bool
    caveats: list[str] = Field(default_factory=list)


def plan_transplantation(
    artifact: ReconstructionArtifact,
    *,
    target_revision: str,
    mode: AdaptationMode = "EXACT",
    rename_map: dict[str, str] | None = None,
    assisted_source: str | None = None,
    assisted_approved: bool = False,
) -> TransplantationPlan:
    """Build a transplantation plan preserving original test identity and assertions."""
    adapted_source = artifact.source_content
    adaptation: AdaptationRecord | None = None

    if mode == "EXACT":
        if rename_map or assisted_source is not None:
            raise ValueError("EXACT transplantation must not alter test source.")
    elif mode == "MECHANICAL_ADAPTATION":
        applied: list[str] = []
        for old_sym, new_sym in sorted((rename_map or {}).items()):
            pattern = re.compile(rf"\b{re.escape(old_sym)}\b")
            if pattern.search(adapted_source):
                adapted_source = pattern.sub(new_sym, adapted_source)
                applied.append(f"{old_sym}->{new_sym}")
        diff = "".join(
            difflib.unified_diff(
                artifact.source_content.splitlines(keepends=True),
                adapted_source.splitlines(keepends=True),
                fromfile=f"{artifact.file_path}@{artifact.source_revision[:8]}",
                tofile=f"{artifact.file_path}@adapted",
            )
        )
        ad_digest = content_digest(adapted_source.encode("utf-8"))
        adaptation = AdaptationRecord(
            adaptation_id=f"adp-{ad_digest[:12]}",
            original_test_id=artifact.test_id,
            original_digest=artifact.source_digest,
            adapted_digest=ad_digest,
            mode=mode,
            diff_text=diff,
            approved=True,
            applied_mappings=applied,
        )
    elif mode == "ASSISTED_ADAPTATION":
        if assisted_source is None:
            raise ValueError("ASSISTED_ADAPTATION requires explicit proposed assisted_source.")
        if not assisted_approved:
            raise PermissionError("ASSISTED_ADAPTATION requires explicit human approval.")
        adapted_source = assisted_source
        diff = "".join(
            difflib.unified_diff(
                artifact.source_content.splitlines(keepends=True),
                adapted_source.splitlines(keepends=True),
                fromfile=f"{artifact.file_path}@{artifact.source_revision[:8]}",
                tofile=f"{artifact.file_path}@assisted",
            )
        )
        ad_digest = content_digest(adapted_source.encode("utf-8"))
        adaptation = AdaptationRecord(
            adaptation_id=f"adp-{ad_digest[:12]}",
            original_test_id=artifact.test_id,
            original_digest=artifact.source_digest,
            adapted_digest=ad_digest,
            mode=mode,
            diff_text=diff,
            approved=True,
        )

    plan_digest = content_digest(
        {
            "repo": artifact.repository_id,
            "test": artifact.test_id,
            "src": artifact.source_revision,
            "dst": target_revision,
            "mode": mode,
            "content": adapted_source,
        }
    )
    return TransplantationPlan(
        plan_id=f"txp-{plan_digest[:12]}",
        repository_id=artifact.repository_id,
        original_test_id=artifact.test_id,
        source_revision=artifact.source_revision,
        target_revision=target_revision,
        mode=mode,
        target_source=adapted_source,
        adaptation=adaptation,
    )


def classify_execution_outcome(
    exit_code: int | None,
    output: str,
    *,
    timed_out: bool = False,
) -> ExecutionOutcome:
    """Classify execution output without conflating nonzero exit codes with defect detections."""
    if timed_out:
        return "TIMEOUT"
    if exit_code is None:
        return "NOT_EXECUTED"
    lower = output.lower()
    if exit_code == 0:
        if "collected 0 items" in lower or "no tests ran" in lower:
            return "COLLECTION_FAILURE"
        return "PASS"

    if "modulenotfounderror" in lower or "importerror" in lower:
        return "IMPORT_FAILURE"
    if "attributeerror" in lower and "has no attribute" in lower:
        return "MISSING_API"
    if "fixture" in lower and "not found" in lower:
        return "FIXTURE_FAILURE"
    if "collected 0 items" in lower or "error collecting" in lower:
        return "COLLECTION_FAILURE"
    if "assertionerror" in lower or re.search(r"\bassert\b.*==", lower):
        return "ASSERTION_FAILURE"
    if "syntaxerror" in lower:
        return "FRAMEWORK_FAILURE"
    return "UNKNOWN"


def validate_baseline_and_repair(
    test_id: str,
    affected: ExperimentResultRecord,
    fixed: ExperimentResultRecord,
) -> BaselineValidationSummary:
    """Compare affected vs. fixed reference executions without forcing validation."""
    caveats: list[str] = []
    validated = affected.outcome == "ASSERTION_FAILURE" and fixed.outcome == "PASS"
    if not validated:
        if affected.outcome != "ASSERTION_FAILURE":
            caveats.append(
                f"Affected reference did not yield ASSERTION_FAILURE (got {affected.outcome})."
            )
        if fixed.outcome != "PASS":
            caveats.append(f"Fixed reference did not pass (got {fixed.outcome}).")
    else:
        caveats.append(
            "Baseline/repair validation alone does not prove earlier matching failures "
            "share the identical root cause."
        )
    return BaselineValidationSummary(
        test_id=test_id,
        affected_outcome=affected.outcome,
        fixed_outcome=fixed.outcome,
        validated=validated,
        caveats=caveats,
    )
