"""Carefully scoped detection debt metrics with denominators and uncertainty."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from bugrewind.contracts import ContractModel, EpistemicCategory


def _parse_iso(ts: str) -> datetime:
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))


def _days_between(start_iso: str, end_iso: str) -> float:
    return (_parse_iso(end_iso) - _parse_iso(start_iso)).total_seconds() / 86400.0


class MetricQuantity(BaseModel):
    """Single reproducible metric with formula, denominator, and caveats."""

    model_config = ConfigDict(frozen=True)

    name: str
    value: float | int | None
    unit: str
    formula: str
    numerator: int | None = None
    denominator: int | None = None
    epistemic_category: EpistemicCategory
    caveats: list[str] = Field(default_factory=list)


class DetectionDebtReport(ContractModel):
    """Scoped detection debt metrics for one defect investigation."""

    defect_id: str
    observed_retrospective_opportunity: MetricQuantity
    report_to_repair: MetricQuantity
    repair_to_test: MetricQuantity
    observed_affected_releases: MetricQuantity
    historical_compatibility_coverage: MetricQuantity
    discovery_interval_known: bool = False


def calculate_detection_debt(
    *,
    defect_id: str,
    earliest_observed_detection_at: str | None,
    earliest_documented_report_at: str | None,
    repair_commit_at: str | None,
    regression_test_intro_at: str | None,
    sampled_release_count: int,
    executable_release_count: int,
    observed_affected_release_count: int,
    discovery_at: str | None = None,
) -> DetectionDebtReport:
    """Compute detection debt intervals without inventing dates or extrapolating releases."""
    opp_val: float | None = None
    opp_caveats = [
        "Retrospective detectability does not prove the defect was historically foreseeable."
    ]
    if earliest_observed_detection_at and earliest_documented_report_at:
        opp_val = round(
            _days_between(earliest_observed_detection_at, earliest_documented_report_at), 2
        )
    else:
        opp_caveats.append("Endpoint(s) missing; interval left unknown.")

    r2r_val: float | None = None
    if earliest_documented_report_at and repair_commit_at:
        r2r_val = round(_days_between(earliest_documented_report_at, repair_commit_at), 2)

    r2t_val: float | None = None
    r2t_caveats = ["Negative values indicate the regression test predated the repair commit."]
    if repair_commit_at and regression_test_intro_at:
        r2t_val = round(_days_between(repair_commit_at, regression_test_intro_at), 2)

    cov_val: float | None = None
    if sampled_release_count > 0:
        cov_val = round(executable_release_count / sampled_release_count, 4)

    return DetectionDebtReport(
        defect_id=defect_id,
        observed_retrospective_opportunity=MetricQuantity(
            name="observed_retrospective_opportunity",
            value=opp_val,
            unit="days",
            formula="earliest_documented_report_at - earliest_observed_detection_at",
            epistemic_category=(
                EpistemicCategory.EXPERIMENTAL_FINDING
                if opp_val is not None
                else EpistemicCategory.UNKNOWN
            ),
            caveats=opp_caveats,
        ),
        report_to_repair=MetricQuantity(
            name="report_to_repair",
            value=r2r_val,
            unit="days",
            formula="repair_commit_at - earliest_documented_report_at",
            epistemic_category=(
                EpistemicCategory.DOCUMENTED if r2r_val is not None else EpistemicCategory.UNKNOWN
            ),
        ),
        repair_to_test=MetricQuantity(
            name="repair_to_test",
            value=r2t_val,
            unit="days",
            formula="regression_test_intro_at - repair_commit_at",
            epistemic_category=(
                EpistemicCategory.DETERMINISTIC_FINDING
                if r2t_val is not None
                else EpistemicCategory.UNKNOWN
            ),
            caveats=r2t_caveats,
        ),
        observed_affected_releases=MetricQuantity(
            name="observed_affected_releases",
            value=observed_affected_release_count,
            unit="releases",
            formula="count(sampled releases with MATCHING_REGRESSION_FAILURE)",
            numerator=observed_affected_release_count,
            denominator=sampled_release_count,
            epistemic_category=EpistemicCategory.EXPERIMENTAL_FINDING,
            caveats=[
                "Count reflects sampled releases only; never extrapolated to untested releases."
            ],
        ),
        historical_compatibility_coverage=MetricQuantity(
            name="historical_compatibility_coverage",
            value=cov_val,
            unit="ratio",
            formula="executable_release_count / sampled_release_count",
            numerator=executable_release_count,
            denominator=sampled_release_count,
            epistemic_category=EpistemicCategory.EXPERIMENTAL_FINDING,
        ),
        discovery_interval_known=discovery_at is not None,
    )
