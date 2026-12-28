"""Unit tests for M04 fix association and regression test discovery."""

from __future__ import annotations

from bugrewind.associations import classify_fix_commit
from bugrewind.history import RevisionRecord
from bugrewind.tests import (
    associate_regression_test,
    extract_test_units,
    is_test_file_path,
)


def _rev(sha: str, subject: str, body: str = "") -> RevisionRecord:
    return RevisionRecord(
        sha=sha,
        parents=["0" * 40],
        is_merge=False,
        author_name="Dev",
        author_email="dev@example.com",
        author_timestamp="2026-02-01T00:00:00Z",
        committer_timestamp="2026-02-01T00:00:00Z",
        subject=subject,
        body=body,
    )


def test_fix_commit_classifications_distinguish_noise() -> None:
    doc = classify_fix_commit(
        repository_id="r1",
        defect_id="d1",
        issue_number="42",
        rev=_rev("1" * 40, "fix(auth): enforce expiry", "Fixes #42"),
        touches_tests=True,
    )
    assert doc.classification == "DOCUMENTED_FIX"

    noise = classify_fix_commit(
        repository_id="r1",
        defect_id="d1",
        issue_number="42",
        rev=_rev("2" * 40, "docs: fix typo in README"),
        touches_production_code=False,
    )
    assert noise.classification == "UNRELATED_CHANGE"

    candidate = classify_fix_commit(
        repository_id="r1",
        defect_id="d1",
        issue_number="42",
        rev=_rev("3" * 40, "fix: handle empty token"),
        touches_tests=False,
    )
    assert candidate.classification == "CANDIDATE_FIX"


def test_extracts_python_and_js_tests_and_excludes_unrelated() -> None:
    assert is_test_file_path("tests/test_auth.py") is True
    assert is_test_file_path("src/auth.test.ts") is True
    assert is_test_file_path("src/auth.py") is False

    py_src = """
import pytest

def test_issue_42_expired_token():
    result = validate_token("expired")
    assert result is False

def test_unrelated_formatting():
    assert format_name("a") == "A"
"""
    units = extract_test_units("tests/test_auth.py", py_src)
    assert len(units) == 2

    reg = associate_regression_test(
        repository_id="r1",
        defect_id="d1",
        issue_number="42",
        source_revision="1" * 40,
        unit=units[0],
        changed_production_symbols={"validate_token"},
        in_fix_commit=True,
    )
    assert reg.association_class == "DOCUMENTED_REGRESSION_TEST"

    unrelated = associate_regression_test(
        repository_id="r1",
        defect_id="d1",
        issue_number="42",
        source_revision="1" * 40,
        unit=units[1],
        changed_production_symbols={"validate_token"},
        in_fix_commit=True,
    )
    assert unrelated.association_class == "AMBIGUOUS_ASSOCIATION"

    js_src = """
import { it, expect } from 'vitest';
it('rejects expired token', () => {
  expect(validateToken('old')).toBe(false);
});
"""
    js_units = extract_test_units("src/auth.test.ts", js_src)
    assert len(js_units) == 1
    assert js_units[0].framework == "vitest"
