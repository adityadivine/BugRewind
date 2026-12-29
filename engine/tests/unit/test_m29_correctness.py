"""Regression tests for M29 audit findings F-01, F-02, and F-03."""

from __future__ import annotations

from bugrewind.associations import classify_fix_commit
from bugrewind.git import SAFE_GIT_CONFIG
from bugrewind.history import RevisionRecord
from bugrewind.transplantation import classify_execution_outcome


def test_f01_safe_git_config_disables_pager_and_hooks() -> None:
    assert "core.pager=cat" in SAFE_GIT_CONFIG
    assert "core.hooksPath=/dev/null" in SAFE_GIT_CONFIG
    assert "protocol.ext.allow=never" in SAFE_GIT_CONFIG


def test_f02_zero_exit_with_no_tests_is_not_pass() -> None:
    assert classify_execution_outcome(0, "collected 0 items") == "COLLECTION_FAILURE"
    assert classify_execution_outcome(0, "no tests ran in 0.01s") == "COLLECTION_FAILURE"
    assert classify_execution_outcome(0, "1 passed in 0.02s") == "PASS"


def test_f03_bare_pr_mention_is_not_candidate_fix() -> None:
    rev = RevisionRecord(
        sha="a" * 40,
        parents=["0" * 40],
        is_merge=False,
        author_name="Dev",
        author_email="dev@example.com",
        author_timestamp="2026-01-01T00:00:00Z",
        committer_timestamp="2026-01-01T00:00:00Z",
        subject="feat(web): add layout polish (#12)",
    )
    assoc = classify_fix_commit(
        repository_id="r1",
        defect_id="d1",
        issue_number=None,
        rev=rev,
        touches_production_code=True,
    )
    assert assoc.classification == "UNKNOWN"
