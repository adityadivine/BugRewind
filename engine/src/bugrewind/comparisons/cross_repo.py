"""Cross-repository research aggregation with isolated identities and bias notes."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

from bugrewind.contracts import ContractModel, EpistemicCategory


class RepositoryStudySummary(BaseModel):
    """Comparable summary metrics for a single repository investigation."""

    model_config = ConfigDict(frozen=True)

    repository_id: str
    name: str
    language: str
    framework: str
    defects_analyzed: int
    executable_revisions: int
    sampled_revisions: int
    median_report_to_repair_days: float | None = None
    median_opportunity_days: float | None = None


class CrossRepositoryReport(ContractModel):
    """Aggregate report comparing compatible repositories without conflating identities."""

    repositories: list[RepositoryStudySummary]
    total_defects_analyzed: int
    total_executable_revisions: int
    total_sampled_revisions: int
    pooled_compatibility_coverage: float | None
    epistemic_category: EpistemicCategory = EpistemicCategory.DETERMINISTIC_FINDING
    selection_bias_notes: list[str] = Field(default_factory=list)


def compare_repositories(summaries: list[RepositoryStudySummary]) -> CrossRepositoryReport:
    """Aggregate repository summaries with isolated IDs and explicit denominators."""
    seen_ids: set[str] = set()
    for item in summaries:
        if item.repository_id in seen_ids:
            raise ValueError(f"Duplicate repository_id in comparison: {item.repository_id!r}")
        seen_ids.add(item.repository_id)

    total_defects = sum(s.defects_analyzed for s in summaries)
    total_exec = sum(s.executable_revisions for s in summaries)
    total_sampled = sum(s.sampled_revisions for s in summaries)
    pooled_cov = round(total_exec / total_sampled, 4) if total_sampled > 0 else None

    bias_notes = [
        "Cross-repository comparisons reflect selected repositories only (selection bias).",
        "Correlations across language, framework, or cadence do not establish causality.",
        "Pooled compatibility uses explicit total_executable / total_sampled denominators.",
    ]
    return CrossRepositoryReport(
        repositories=list(summaries),
        total_defects_analyzed=total_defects,
        total_executable_revisions=total_exec,
        total_sampled_revisions=total_sampled,
        pooled_compatibility_coverage=pooled_cov,
        selection_bias_notes=bias_notes,
    )
