"""Unit tests for M14 cross-repository research aggregation."""

from __future__ import annotations

import pytest

from bugrewind.comparisons.cross_repo import RepositoryStudySummary, compare_repositories


def test_cross_repo_aggregates_with_valid_denominators_and_bias_notes() -> None:
    r1 = RepositoryStudySummary(
        repository_id="repo-a",
        name="alpha",
        language="python",
        framework="pytest",
        defects_analyzed=4,
        executable_revisions=8,
        sampled_revisions=10,
    )
    r2 = RepositoryStudySummary(
        repository_id="repo-b",
        name="beta",
        language="typescript",
        framework="vitest",
        defects_analyzed=6,
        executable_revisions=2,
        sampled_revisions=10,
    )
    report = compare_repositories([r1, r2])
    assert report.total_defects_analyzed == 10
    assert report.total_executable_revisions == 10
    assert report.total_sampled_revisions == 20
    assert report.pooled_compatibility_coverage == 0.5
    assert any("selection bias" in n for n in report.selection_bias_notes)

    with pytest.raises(ValueError, match="Duplicate repository_id"):
        compare_repositories([r1, r1])
