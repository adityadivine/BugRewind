"""Repository validation, inspection, and metadata models."""

from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path
from typing import Literal
from urllib.parse import urlparse

from pydantic import Field

from bugrewind.contracts import ContractModel, content_digest
from bugrewind.git import run_git, validate_git_ref
from bugrewind.security import SecurityViolationError


class RepositoryRecord(ContractModel):
    """Canonical repository metadata matching repository-v1.json."""

    repository_id: str
    name: str
    source_kind: Literal["local", "github", "git_url"]
    origin_url: str | None = None
    default_branch: str
    head_commit: str | None = None
    is_shallow: bool = False
    acquisition_timestamp: str = Field(
        default_factory=lambda: datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    )


def validate_repository_url(url: str) -> str:
    """Validate remote repository URL against unsafe protocols."""
    if not url or url.startswith("-"):
        raise SecurityViolationError(f"Unsafe repository URL: {url!r}")
    parsed = urlparse(url)
    if parsed.scheme not in {"https", "http"}:
        raise SecurityViolationError(
            f"Unsupported remote URL scheme {parsed.scheme!r}; only https/http allowed."
        )
    if not parsed.netloc:
        raise SecurityViolationError(f"Repository URL missing host: {url!r}")
    return url


def inspect_local_repository(repo_path: Path) -> RepositoryRecord:
    """Inspect a local Git repository without modifying its working tree or config."""
    resolved = repo_path.resolve()
    top = run_git(resolved, ["rev-parse", "--show-toplevel"]).stdout.strip()
    top_path = Path(top).resolve()

    head_res = run_git(top_path, ["rev-parse", "HEAD"], check=False)
    head_commit = head_res.stdout.strip() if head_res.returncode == 0 else None

    branch_res = run_git(top_path, ["symbolic-ref", "--short", "HEAD"], check=False)
    default_branch = branch_res.stdout.strip() if branch_res.returncode == 0 else "HEAD"

    shallow_res = run_git(top_path, ["rev-parse", "--is-shallow-repository"], check=False)
    is_shallow = shallow_res.stdout.strip().lower() == "true"

    origin_res = run_git(top_path, ["config", "--get", "remote.origin.url"], check=False)
    origin_url = origin_res.stdout.strip() if origin_res.returncode == 0 else None

    repo_id = f"repo-{content_digest({'path': str(top_path), 'origin': origin_url})[:12]}"
    return RepositoryRecord(
        repository_id=repo_id,
        name=top_path.name,
        source_kind="local",
        origin_url=origin_url,
        default_branch=default_branch,
        head_commit=head_commit,
        is_shallow=is_shallow,
    )


def resolve_revision(repo_path: Path, rev: str) -> str:
    """Resolve a branch, tag, or commit prefix to a full commit SHA."""
    safe_ref = validate_git_ref(rev)
    res = run_git(repo_path, ["rev-parse", "--verify", f"{safe_ref}^{{commit}}"])
    return res.stdout.strip()
