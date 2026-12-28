"""Integration tests for M05 conservative SZZ introducing commit analysis."""

from __future__ import annotations

import subprocess
from pathlib import Path

from bugrewind.introduction import find_introduction_candidates


def _git(repo: Path, *args: str) -> str:
    proc = subprocess.run(
        ["git", "-C", str(repo), *args],
        check=True,
        capture_output=True,
        text=True,
    )
    return proc.stdout.strip()


def test_szz_tracks_renamed_bug_intro_and_flags_caveats(tmp_path: Path) -> None:
    repo = tmp_path / "szz-repo"
    repo.mkdir()
    _git(repo, "init", "-b", "main")
    _git(repo, "config", "user.name", "BugRewind Test")
    _git(repo, "config", "user.email", "test@bugrewind.local")

    (repo / "calc.py").write_text("def add(a, b):\n    return a + b\n", encoding="utf-8")
    _git(repo, "add", "calc.py")
    _git(repo, "commit", "-m", "feat: initial calc")

    (repo / "calc.py").write_text("def add(a, b):\n    return a - b\n", encoding="utf-8")
    _git(repo, "add", "calc.py")
    _git(repo, "commit", "-m", "feat: switch operator")
    intro_sha = _git(repo, "rev-parse", "HEAD")

    _git(repo, "mv", "calc.py", "math_utils.py")
    _git(repo, "commit", "-m", "refactor: rename calc to math_utils")

    (repo / "math_utils.py").write_text("def add(a, b):\n    return a + b\n", encoding="utf-8")
    _git(repo, "add", "math_utils.py")
    _git(repo, "commit", "-m", "fix: restore addition")
    fix_sha = _git(repo, "rev-parse", "HEAD")

    candidates = find_introduction_candidates(
        repo,
        repository_id="repo-szz",
        defect_id="def-1",
        fix_commit_sha=fix_sha,
    )
    assert len(candidates) >= 1
    assert candidates[0].candidate_commit_sha == intro_sha
    assert candidates[0].is_verified_root_cause is False
    assert candidates[0].caveats


def test_addition_only_fix_returns_no_blamed_candidate(tmp_path: Path) -> None:
    repo = tmp_path / "add-only"
    repo.mkdir()
    _git(repo, "init", "-b", "main")
    _git(repo, "config", "user.name", "BugRewind Test")
    _git(repo, "config", "user.email", "test@bugrewind.local")

    (repo / "app.py").write_text("def run():\n    return 1\n", encoding="utf-8")
    _git(repo, "add", "app.py")
    _git(repo, "commit", "-m", "feat: init")

    (repo / "app.py").write_text(
        "def run():\n    if False:\n        return 0\n    return 1\n", encoding="utf-8"
    )
    _git(repo, "add", "app.py")
    _git(repo, "commit", "-m", "fix: add missing guard")
    fix_sha = _git(repo, "rev-parse", "HEAD")

    candidates = find_introduction_candidates(
        repo,
        repository_id="repo-add",
        defect_id="def-2",
        fix_commit_sha=fix_sha,
    )
    assert candidates == []
