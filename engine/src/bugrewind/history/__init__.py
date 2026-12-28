"""Bounded Git history traversal, commit graph, rename tracking, and source retrieval."""

from __future__ import annotations

from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from bugrewind.contracts import content_digest
from bugrewind.git import run_git, validate_git_ref
from bugrewind.security import validate_repo_relative_path

TraversalMode = Literal["first_parent", "full"]

_FIELD_SEP = "\x1f"
_RECORD_SEP = "\x1e"


class RevisionRecord(BaseModel):
    """Structured metadata for a single Git commit."""

    model_config = ConfigDict(frozen=True)

    sha: str
    parents: list[str]
    is_merge: bool
    author_name: str
    author_email: str
    author_timestamp: str
    committer_timestamp: str
    subject: str
    body: str = ""
    tags: list[str] = Field(default_factory=list)


class FileHistoryEntry(BaseModel):
    """Rename-aware file history record."""

    model_config = ConfigDict(frozen=True)

    sha: str
    status: str
    path: str
    old_path: str | None = None


class HistoryScanResult(BaseModel):
    """Result of a bounded repository history scan."""

    model_config = ConfigDict(frozen=True)

    mode: TraversalMode
    ref: str
    max_commits: int
    truncated: bool
    revisions: list[RevisionRecord]
    scan_digest: str


class GitHistoryCache:
    """Simple in-memory content-digest cache for expensive read-only Git queries."""

    def __init__(self) -> None:
        self._sources: dict[str, str] = {}
        self._scans: dict[str, HistoryScanResult] = {}

    def get_source(self, repo_key: str, sha: str, path: str) -> str | None:
        return self._sources.get(f"{repo_key}:{sha}:{path}")

    def set_source(self, repo_key: str, sha: str, path: str, content: str) -> None:
        self._sources[f"{repo_key}:{sha}:{path}"] = content

    def get_scan(self, key: str) -> HistoryScanResult | None:
        return self._scans.get(key)

    def set_scan(self, key: str, result: HistoryScanResult) -> None:
        self._scans[key] = result


def _collect_tags(repo_path: Path) -> dict[str, list[str]]:
    res = run_git(
        repo_path,
        [
            "for-each-ref",
            "--format=%(if)%(*objectname)%(then)%(*objectname)%(else)%(objectname)%(end)"
            f"{_FIELD_SEP}%(refname:short)",
            "refs/tags",
        ],
        check=False,
    )
    tags_by_sha: dict[str, list[str]] = {}
    if res.returncode != 0:
        return tags_by_sha
    for line in res.stdout.splitlines():
        if _FIELD_SEP not in line:
            continue
        sha, tag = line.split(_FIELD_SEP, 1)
        tags_by_sha.setdefault(sha.strip(), []).append(tag.strip())
    return tags_by_sha


def scan_history(
    repo_path: Path,
    *,
    ref: str = "HEAD",
    max_commits: int = 200,
    mode: TraversalMode = "full",
    cache: GitHistoryCache | None = None,
) -> HistoryScanResult:
    """Traverse commit history in bounded first-parent or full reachable mode."""
    if max_commits < 1:
        raise ValueError("max_commits must be >= 1")
    safe_ref = validate_git_ref(ref)
    resolved_head = run_git(repo_path, ["rev-parse", safe_ref]).stdout.strip()

    cache_key = content_digest(
        {"repo": str(repo_path.resolve()), "head": resolved_head, "max": max_commits, "mode": mode}
    )
    if cache is not None:
        cached = cache.get_scan(cache_key)
        if cached is not None:
            return cached

    fmt = _FIELD_SEP.join(["%H", "%P", "%an", "%ae", "%aI", "%cI", "%s", "%b"]) + _RECORD_SEP
    args = ["log", f"--max-count={max_commits + 1}", f"--pretty=format:{fmt}"]
    if mode == "first_parent":
        args.append("--first-parent")
    args.append(safe_ref)

    res = run_git(repo_path, args)
    tags_by_sha = _collect_tags(repo_path)

    raw_records = [r for r in res.stdout.split(_RECORD_SEP) if r.strip()]
    truncated = len(raw_records) > max_commits
    raw_records = raw_records[:max_commits]

    revisions: list[RevisionRecord] = []
    for raw in raw_records:
        parts = raw.lstrip("\n").split(_FIELD_SEP)
        if len(parts) < 8:
            continue
        sha, parents_str, an, ae, ai, ci, subject, body = parts[:8]
        sha = sha.strip()
        parents = [p for p in parents_str.strip().split(" ") if p]
        revisions.append(
            RevisionRecord(
                sha=sha,
                parents=parents,
                is_merge=len(parents) > 1,
                author_name=an,
                author_email=ae,
                author_timestamp=ai,
                committer_timestamp=ci,
                subject=subject,
                body=body.strip(),
                tags=sorted(tags_by_sha.get(sha, [])),
            )
        )

    result = HistoryScanResult(
        mode=mode,
        ref=safe_ref,
        max_commits=max_commits,
        truncated=truncated,
        revisions=revisions,
        scan_digest=content_digest([r.sha for r in revisions]),
    )
    if cache is not None:
        cache.set_scan(cache_key, result)
    return result


def get_historical_file(
    repo_path: Path,
    revision: str,
    rel_path: str,
    *,
    cache: GitHistoryCache | None = None,
) -> str:
    """Retrieve exact file content at a historical revision without checkout."""
    safe_rev = validate_git_ref(revision)
    safe_path = validate_repo_relative_path(rel_path)
    repo_key = str(repo_path.resolve())
    if cache is not None:
        cached = cache.get_source(repo_key, safe_rev, safe_path)
        if cached is not None:
            return cached
    res = run_git(repo_path, ["show", f"{safe_rev}:{safe_path}"])
    if cache is not None:
        cache.set_source(repo_key, safe_rev, safe_path, res.stdout)
    return res.stdout


def get_file_history(
    repo_path: Path,
    rel_path: str,
    *,
    ref: str = "HEAD",
    max_commits: int = 100,
) -> list[FileHistoryEntry]:
    """Return rename-aware history entries for a file path."""
    safe_ref = validate_git_ref(ref)
    safe_path = validate_repo_relative_path(rel_path)
    res = run_git(
        repo_path,
        [
            "log",
            "--follow",
            "--find-renames",
            f"--max-count={max_commits}",
            "--name-status",
            "--pretty=format:%H",
            safe_ref,
            "--",
            safe_path,
        ],
    )
    entries: list[FileHistoryEntry] = []
    current_sha: str | None = None
    for line in res.stdout.splitlines():
        line = line.strip()
        if not line:
            continue
        if len(line) == 40 and all(c in "0123456789abcdef" for c in line):
            current_sha = line
            continue
        if current_sha is None:
            continue
        cols = line.split("\t")
        status = cols[0]
        if status.startswith("R") and len(cols) >= 3:
            entries.append(
                FileHistoryEntry(sha=current_sha, status=status, old_path=cols[1], path=cols[2])
            )
        elif len(cols) >= 2:
            entries.append(FileHistoryEntry(sha=current_sha, status=status, path=cols[1]))
    return entries
