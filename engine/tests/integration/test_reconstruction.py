"""Integration tests for M06 historical reconstruction and compatibility."""

from __future__ import annotations

import subprocess
from pathlib import Path

from bugrewind.compatibility import assess_compatibility
from bugrewind.reconstruction import reconstruct_regression_test


def _git(repo: Path, *args: str) -> str:
    proc = subprocess.run(
        ["git", "-C", str(repo), *args],
        check=True,
        capture_output=True,
        text=True,
    )
    return proc.stdout.strip()


def test_reconstructs_exact_source_and_classifies_compatibility(tmp_path: Path) -> None:
    repo = tmp_path / "rec-repo"
    repo.mkdir()
    _git(repo, "init", "-b", "main")
    _git(repo, "config", "user.name", "BugRewind Test")
    _git(repo, "config", "user.email", "test@bugrewind.local")

    test_src = (
        "from auth import validate_token\n\ndef test_expiry():\n    assert validate_token('x')\n"
    )
    (repo / "test_auth.py").write_text(test_src, encoding="utf-8")
    _git(repo, "add", "test_auth.py")
    _git(repo, "commit", "-m", "test: add regression test")
    rev_sha = _git(repo, "rev-parse", "HEAD")

    art = reconstruct_regression_test(
        repo,
        repository_id="repo-1",
        test_id="t-1",
        source_revision=rev_sha,
        file_path="test_auth.py",
    )
    assert art.source_content == test_src
    assert art.imported_modules == ["auth"]
    assert art.imported_symbols == ["auth:validate_token"]

    missing = assess_compatibility(
        art,
        target_revision="old-sha",
        target_available_modules={"auth"},
        target_symbols={"other_fn"},
    )
    assert missing.status == "TARGET_API_MISSING"

    mapped = assess_compatibility(
        art,
        target_revision="old-sha",
        target_available_modules={"auth"},
        target_symbols={"check_token"},
        rename_map={"validate_token": "check_token"},
    )
    assert mapped.status == "COMPATIBLE_WITH_MECHANICAL_ADAPTATION"

    dep_blocked = assess_compatibility(
        art,
        target_revision="old-sha",
        target_available_modules=set(),
    )
    assert dep_blocked.status == "DEPENDENCY_BLOCKED"
