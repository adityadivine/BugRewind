"""Historical test suite comparison separating observed detection from inferred coverage."""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from bugrewind.contracts import ContractModel, EpistemicCategory

SuiteProtectionClass = Literal[
    "OBSERVED_HISTORICAL_DETECTION",
    "RELATED_TEST_PRESENT",
    "RELEVANT_COVERAGE_PRESENT",
    "NO_CANDIDATE_FOUND",
    "NOT_EVALUATED",
    "INCONCLUSIVE",
]


class HistoricalSuiteAssessment(ContractModel):
    """Assessment of whether an earlier revision's existing test suite detected a defect."""

    repository_id: str
    defect_id: str
    target_revision: str
    classification: SuiteProtectionClass
    epistemic_category: EpistemicCategory
    existing_test_count: int | None = None
    related_test_paths: list[str] = Field(default_factory=list)
    observed_detecting_tests: list[str] = Field(default_factory=list)
    caveats: list[str] = Field(default_factory=list)


def evaluate_historical_suite(
    *,
    repository_id: str,
    defect_id: str,
    target_revision: str,
    evaluated: bool,
    existing_test_count: int | None = None,
    observed_detecting_tests: list[str] | None = None,
    related_test_paths: list[str] | None = None,
    has_relevant_coverage: bool = False,
) -> HistoricalSuiteAssessment:
    """Classify historical suite protection without making unsupported absence claims."""
    detecting = list(observed_detecting_tests or [])
    related = list(related_test_paths or [])
    caveats: list[str] = []

    if not evaluated:
        return HistoricalSuiteAssessment(
            repository_id=repository_id,
            defect_id=defect_id,
            target_revision=target_revision,
            classification="NOT_EVALUATED",
            epistemic_category=EpistemicCategory.UNKNOWN,
            existing_test_count=existing_test_count,
            caveats=["Historical test suite was not executed or inventoried at this revision."],
        )

    if detecting:
        return HistoricalSuiteAssessment(
            repository_id=repository_id,
            defect_id=defect_id,
            target_revision=target_revision,
            classification="OBSERVED_HISTORICAL_DETECTION",
            epistemic_category=EpistemicCategory.EXPERIMENTAL_FINDING,
            existing_test_count=existing_test_count,
            related_test_paths=related,
            observed_detecting_tests=detecting,
        )
    if related:
        caveats.append(
            "Related historical test(s) existed, but absence of matching failure does not prove "
            "the suite was incapable of detection."
        )
        return HistoricalSuiteAssessment(
            repository_id=repository_id,
            defect_id=defect_id,
            target_revision=target_revision,
            classification="RELATED_TEST_PRESENT",
            epistemic_category=EpistemicCategory.STATIC_INFERENCE,
            existing_test_count=existing_test_count,
            related_test_paths=related,
            caveats=caveats,
        )
    if has_relevant_coverage:
        caveats.append("Coverage indicates execution only, not assertion effectiveness.")
        return HistoricalSuiteAssessment(
            repository_id=repository_id,
            defect_id=defect_id,
            target_revision=target_revision,
            classification="RELEVANT_COVERAGE_PRESENT",
            epistemic_category=EpistemicCategory.STATIC_INFERENCE,
            existing_test_count=existing_test_count,
            caveats=caveats,
        )
    caveats.append(
        "No matching candidate test was found; unexecuted or indirect tests may still detect it."
    )
    return HistoricalSuiteAssessment(
        repository_id=repository_id,
        defect_id=defect_id,
        target_revision=target_revision,
        classification="NO_CANDIDATE_FOUND",
        epistemic_category=EpistemicCategory.INCONCLUSIVE,
        existing_test_count=existing_test_count,
        caveats=caveats,
    )
