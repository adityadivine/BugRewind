"""Flagship historical detectability matrix and failure-signature matching."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from bugrewind.contracts import ContractModel, EpistemicCategory, content_digest
from bugrewind.execution import AdaptationMode
from bugrewind.transplantation import ExecutionOutcome

DetectabilityCellStatus = Literal[
    "PASS",
    "MATCHING_REGRESSION_FAILURE",
    "OTHER_ASSERTION_FAILURE",
    "INCOMPATIBLE",
    "INFRASTRUCTURE_FAILURE",
    "FLAKY",
    "SKIPPED",
    "UNTESTED",
    "UNKNOWN",
]


class DetectabilityObservation(ContractModel):
    """Evidence-backed cell observation for one (test_id, target_revision) pair."""

    observation_id: str
    repository_id: str
    test_id: str
    source_revision: str
    target_revision: str
    target_timestamp: str | None = None
    adaptation_mode: AdaptationMode = "EXACT"
    outcome: ExecutionOutcome
    cell_status: DetectabilityCellStatus
    failure_signature: str | None = None
    signature_matched: bool = False
    experiment_result_id: str
    evidence_ids: list[str] = Field(default_factory=list)
    epistemic_category: EpistemicCategory = EpistemicCategory.EXPERIMENTAL_FINDING


class MatrixCell(BaseModel):
    """Single cell in a detectability matrix; never interpolated."""

    model_config = ConfigDict(frozen=True)

    test_id: str
    revision: str
    status: DetectabilityCellStatus
    observation_id: str | None = None
    experiment_result_id: str | None = None


class DetectabilityMatrix(BaseModel):
    """Observed detectability matrix across regression tests and sampled revisions."""

    model_config = ConfigDict(frozen=True)

    revisions: list[str]
    test_ids: list[str]
    cells: dict[str, list[MatrixCell]]
    earliest_observed_detection: dict[str, str | None]
    untested_cell_count: int
    matrix_digest: str


def match_failure_signature(expected_signature: str | None, observed_signature: str | None) -> bool:
    """Conservatively check whether an observed failure matches the expected regression."""
    if not expected_signature or not observed_signature:
        return False
    return expected_signature.strip().lower() == observed_signature.strip().lower()


def classify_cell_status(
    outcome: ExecutionOutcome,
    *,
    expected_signature: str | None = None,
    observed_signature: str | None = None,
) -> tuple[DetectabilityCellStatus, bool]:
    """Map an execution outcome and signature comparison to a detectability cell status."""
    if outcome == "PASS":
        return "PASS", False
    if outcome == "ASSERTION_FAILURE":
        if match_failure_signature(expected_signature, observed_signature):
            return "MATCHING_REGRESSION_FAILURE", True
        return "OTHER_ASSERTION_FAILURE", False
    if outcome in {"IMPORT_FAILURE", "MISSING_API", "DEPENDENCY_FAILURE", "FRAMEWORK_FAILURE"}:
        return "INCOMPATIBLE", False
    if outcome in {"TIMEOUT", "RESOURCE_LIMIT", "INFRASTRUCTURE_FAILURE", "COLLECTION_FAILURE"}:
        return "INFRASTRUCTURE_FAILURE", False
    if outcome == "FLAKY":
        return "FLAKY", False
    if outcome == "SKIPPED":
        return "SKIPPED", False
    if outcome == "NOT_EXECUTED":
        return "UNTESTED", False
    return "UNKNOWN", False


def build_detectability_matrix(
    test_ids: list[str],
    ordered_revisions: list[str],
    observations: list[DetectabilityObservation],
) -> DetectabilityMatrix:
    """Build a detectability matrix without ever interpolating untested cells."""
    obs_map: dict[tuple[str, str], DetectabilityObservation] = {
        (obs.test_id, obs.target_revision): obs for obs in observations
    }
    cells: dict[str, list[MatrixCell]] = {}
    earliest: dict[str, str | None] = {}
    untested_count = 0

    for tid in test_ids:
        row: list[MatrixCell] = []
        first_match: str | None = None
        for rev in ordered_revisions:
            obs = obs_map.get((tid, rev))
            if obs is None:
                untested_count += 1
                row.append(MatrixCell(test_id=tid, revision=rev, status="UNTESTED"))
                continue
            row.append(
                MatrixCell(
                    test_id=tid,
                    revision=rev,
                    status=obs.cell_status,
                    observation_id=obs.observation_id,
                    experiment_result_id=obs.experiment_result_id,
                )
            )
            if first_match is None and obs.cell_status == "MATCHING_REGRESSION_FAILURE":
                first_match = rev
        cells[tid] = row
        earliest[tid] = first_match

    digest = content_digest(
        {
            "revisions": ordered_revisions,
            "tests": test_ids,
            "statuses": {tid: [c.status for c in row] for tid, row in cells.items()},
        }
    )
    return DetectabilityMatrix(
        revisions=list(ordered_revisions),
        test_ids=list(test_ids),
        cells=cells,
        earliest_observed_detection=earliest,
        untested_cell_count=untested_count,
        matrix_digest=digest,
    )
