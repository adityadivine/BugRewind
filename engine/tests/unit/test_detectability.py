"""Unit tests for M09 detectability matrix and signature matching."""

from __future__ import annotations

from bugrewind.detectability import (
    DetectabilityObservation,
    build_detectability_matrix,
    classify_cell_status,
)


def _obs(
    test_id: str,
    rev: str,
    outcome: str,
    *,
    expected_sig: str = "AssertionError: expired token accepted",
    observed_sig: str | None = None,
) -> DetectabilityObservation:
    status, matched = classify_cell_status(
        outcome,  # type: ignore[arg-type]
        expected_signature=expected_sig,
        observed_signature=observed_sig,
    )
    return DetectabilityObservation(
        observation_id=f"obs-{test_id}-{rev}",
        repository_id="repo-1",
        test_id=test_id,
        source_revision="fix-sha",
        target_revision=rev,
        outcome=outcome,  # type: ignore[arg-type]
        cell_status=status,
        failure_signature=observed_sig,
        signature_matched=matched,
        experiment_result_id=f"res-{test_id}-{rev}",
    )


def test_matrix_never_interpolates_and_checks_signatures() -> None:
    sig = "AssertionError: expired token accepted"
    observations = [
        _obs("t1", "v1.0", "PASS"),
        _obs(
            "t1",
            "v1.1",
            "ASSERTION_FAILURE",
            expected_sig=sig,
            observed_sig="AssertionError: other",
        ),
        _obs("t1", "v1.2", "ASSERTION_FAILURE", expected_sig=sig, observed_sig=sig),
        # v1.3 intentionally omitted -> must remain UNTESTED
        _obs("t1", "v1.4", "PASS"),
    ]
    matrix = build_detectability_matrix(
        test_ids=["t1"],
        ordered_revisions=["v1.0", "v1.1", "v1.2", "v1.3", "v1.4"],
        observations=observations,
    )
    statuses = [c.status for c in matrix.cells["t1"]]
    assert statuses == [
        "PASS",
        "OTHER_ASSERTION_FAILURE",
        "MATCHING_REGRESSION_FAILURE",
        "UNTESTED",
        "PASS",
    ]
    assert matrix.untested_cell_count == 1
    assert matrix.earliest_observed_detection["t1"] == "v1.2"
