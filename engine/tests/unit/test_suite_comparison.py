"""Unit tests for M13 historical suite comparison."""

from __future__ import annotations

from bugrewind.comparisons import evaluate_historical_suite


def test_historical_suite_separates_observed_inferred_and_unevaluated() -> None:
    obs = evaluate_historical_suite(
        repository_id="r1",
        defect_id="d1",
        target_revision="v1.0",
        evaluated=True,
        existing_test_count=12,
        observed_detecting_tests=["tests/test_auth.py::test_expired"],
    )
    assert obs.classification == "OBSERVED_HISTORICAL_DETECTION"
    assert obs.epistemic_category == "EXPERIMENTAL_FINDING"

    rel = evaluate_historical_suite(
        repository_id="r1",
        defect_id="d1",
        target_revision="v1.0",
        evaluated=True,
        related_test_paths=["tests/test_auth.py"],
    )
    assert rel.classification == "RELATED_TEST_PRESENT"
    assert rel.epistemic_category == "STATIC_INFERENCE"

    none = evaluate_historical_suite(
        repository_id="r1",
        defect_id="d1",
        target_revision="v1.0",
        evaluated=True,
    )
    assert none.classification == "NO_CANDIDATE_FOUND"
    assert none.epistemic_category == "INCONCLUSIVE"
    assert any("indirect tests" in c for c in none.caveats)

    uneval = evaluate_historical_suite(
        repository_id="r1",
        defect_id="d1",
        target_revision="v1.0",
        evaluated=False,
    )
    assert uneval.classification == "NOT_EVALUATED"
