"""Security helpers for path validation and safe repository handling."""

from __future__ import annotations

from pathlib import Path, PurePosixPath


class SecurityViolationError(ValueError):
    """Raised when an untrusted input violates a BugRewind security boundary."""


def validate_repo_relative_path(raw_path: str) -> str:
    """Validate and normalize a repository-relative POSIX path.

    Rejects empty paths, absolute paths, Windows drive letters, NUL bytes,
    and parent-directory traversal segments.
    """
    if not raw_path or "\x00" in raw_path:
        raise SecurityViolationError("Invalid empty or NUL-containing repository path.")
    normalized = raw_path.replace("\\", "/")
    if normalized.startswith("/") or (len(normalized) >= 2 and normalized[1] == ":"):
        raise SecurityViolationError(f"Absolute path not permitted: {raw_path!r}")
    pure = PurePosixPath(normalized)
    if any(part == ".." for part in pure.parts):
        raise SecurityViolationError(f"Path traversal not permitted: {raw_path!r}")
    return pure.as_posix()


def ensure_within_root(root: Path, candidate: Path) -> Path:
    """Resolve candidate and ensure it remains strictly inside root."""
    root_resolved = root.resolve()
    cand_resolved = candidate.resolve()
    try:
        cand_resolved.relative_to(root_resolved)
    except ValueError as exc:
        raise SecurityViolationError(
            f"Path escapes controlled root: {candidate!s} is outside {root!s}"
        ) from exc
    return cand_resolved
