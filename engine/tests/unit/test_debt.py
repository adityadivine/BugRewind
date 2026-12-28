"""Unit tests for M12 detection debt metrics."""

from __future__ import annotations

from bugrewind.debt import calculate_detection_debt


def test_calculates_intervals_denominators_and_allows_negative_test_delay() -> None:
    report = calculate_detection_debt(
        defect_id="d1",
        earliest_observed_detection_at="2026-01-15T00:00:00Z",
        earliest_documented_report_at="2026-06-20T00:00:00Z",
        repair_commit_at="2026-06-25T00:00:00Z",
        regression_test_intro_at="2026-06-23T00:00:00Z",  # predates repair
        sampled_release_count=5,
        executable_release_count=4,
        observed_affected_release_count=3,
    )
    assert report.observed_retrospective_opportunity.value == 156.0
    assert report.report_to_repair.value == 5.0
    assert report.repair_to_test.value == -2.0
    assert report.observed_affected_releases.value == 3
    assert report.observed_affected_releases.denominator == 5
    assert report.historical_compatibility_coverage.value == 0.8
    assert report.discovery_interval_known is False


def test_missing_endpoints_stay_unknown() -> None:
    report = calculate_detection_debt(
        defect_id="d2",
        earliest_observed_detection_at=None,
        earliest_documented_report_at=None,
        repair_commit_at="2026-06-25T00:00:00Z",
        regression_test_intro_at=None,
        sampled_release_count=0,
        executable_release_count=0,
        observed_affected_release_count=0,
    )
    assert report.observed_retrospective_opportunity.value is None
    assert report.observed_retrospective_opportunity.epistemic_category == "UNKNOWN"
    assert report.historical_compatibility_coverage.value is None
