"""Integration tests for M02 Git history engine using real temporary Git repos."""

from __future__ import annotations

import subprocess
from pathlib import Path

import pytest

from bugrewind.history import (
    GitHistoryCache,
    get_file_history,
    get_historical_file,
    scan_history,
)
from bugrewind.repositories import inspect_local_repository, validate_repository_url
from bugrewind.security import SecurityViolationError


def _git(repo: Path, *args: str) -> str:
    proc = subprocess.run(
        ["git", "-C", str(repo), *args],
        check=True,
        capture_output=True,
        text=True,
    )
    return proc.stdout.strip()


def _init_repo(tmp_path: Path) -> Path:
    repo = tmp_path / "sample-repo"
    repo.mkdir()
    _git(repo, "init", "-b", "main")
    _git(repo, "config", "user.name", "BugRewind Test")
    _git(repo, "config", "user.email", "test@bugrewind.local")

    (repo / "calc.py").write_text("def add(a, b):\n    return a + b\n", encoding="utf-8")
    _git(repo, "add", "calc.py")
    _git(repo, "commit", "-m", "feat: initial add")
    _git(repo, "tag", "v1.0")

    (repo / "calc.py").write_text("def add(a, b):\n    return a - b\n", encoding="utf-8")
    _git(repo, "add", "calc.py")
    _git(repo, "commit", "-m", "feat: introduce bug in add")

    _git(repo, "mv", "calc.py", "math_utils.py")
    _git(repo, "commit", "-m", "refactor: rename calc.py to math_utils.py")

    (repo / "math_utils.py").write_text("def add(a, b):\n    return a + b\n", encoding="utf-8")
    _git(repo, "add", "math_utils.py")
    _git(repo, "commit", "-m", "fix: restore addition")
    _git(repo, "tag", "v1.1")
    return repo


def test_inspect_and_scan_history_modes(tmp_path: Path) -> None:
    repo = _init_repo(tmp_path)
    before_status = _git(repo, "status", "--porcelain")

    info = inspect_local_repository(repo)
    assert info.name == "sample-repo"
    assert info.default_branch == "main"
    assert info.head_commit is not None
    assert info.is_shallow is False

    cache = GitHistoryCache()
    full_scan = scan_history(repo, max_commits=2, mode="full", cache=cache)
    assert len(full_scan.revisions) == 2
    assert full_scan.truncated is True

    cached_scan = scan_history(repo, max_commits=2, mode="full", cache=cache)
    assert cached_scan.scan_digest == full_scan.scan_digest

    all_scan = scan_history(repo, max_commits=10, mode="first_parent")
    assert len(all_scan.revisions) == 4
    assert all_scan.truncated is False
    assert "v1.1" in all_scan.revisions[0].tags
    assert "v1.0" in all_scan.revisions[-1].tags

    # Original repository working tree remains untouched
    assert _git(repo, "status", "--porcelain") == before_status


def test_rename_tracking_and_historical_source_retrieval(tmp_path: Path) -> None:
    repo = _init_repo(tmp_path)
    history = get_file_history(repo, "math_utils.py")
    assert any(entry.status.startswith("R") and entry.old_path == "calc.py" for entry in history)

    content_v1 = get_historical_file(repo, "v1.0", "calc.py")
    assert "return a + b" in content_v1


def test_security_rejects_traversal_and_unsafe_urls_and_refs(tmp_path: Path) -> None:
    repo = _init_repo(tmp_path)
    with pytest.raises(SecurityViolationError):
        get_historical_file(repo, "HEAD", "../secret.txt")
    with pytest.raises(SecurityViolationError):
        get_historical_file(repo, "--exec=evil", "calc.py")
    with pytest.raises(SecurityViolationError):
        validate_repository_url("ext::sh -c evil")
    with pytest.raises(SecurityViolationError):
        validate_repository_url("file:///etc/passwd")
    assert validate_repository_url("https://github.com/adityadivine/BugRewind").startswith(
        "https://"
    )
