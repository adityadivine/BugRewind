"""Conservative SZZ-style candidate bug-introducing commit analysis."""

from __future__ import annotations

import re
from pathlib import Path

from pydantic import Field

from bugrewind.contracts import ContractModel, EpistemicCategory, content_digest
from bugrewind.git import run_git, validate_git_ref

_HUNK_OLD_RE = re.compile(r"^@@ -(\d+)(?:,(\d+))? \+\d+(?:,\d+)? @@")
_DIFF_FILE_RE = re.compile(r"^--- a/(.+)$")
_REFACTOR_PREFIX_RE = re.compile(r"^(?:refactor|style|format|chore)(?:\([^)]+\))?:", re.IGNORECASE)


class IntroductionCandidateRecord(ContractModel):
    """Candidate introducing commit (never automatically a verified root cause)."""

    candidate_id: str
    repository_id: str
    defect_id: str
    fix_commit_sha: str
    candidate_commit_sha: str
    szz_variant: str = "conservative-blame-CMw"
    blamed_line_count: int
    blamed_files: list[str] = Field(default_factory=list)
    epistemic_category: EpistemicCategory = EpistemicCategory.STATIC_INFERENCE
    caveats: list[str] = Field(default_factory=list)
    is_verified_root_cause: bool = False  # Always False from static SZZ alone


def _is_non_semantic_line(line: str) -> bool:
    stripped = line.strip()
    return (
        not stripped
        or stripped.startswith("#")
        or stripped.startswith("//")
        or stripped.startswith("/*")
        or stripped.startswith("*")
    )


def _extract_deleted_lines(repo_path: Path, fix_sha: str) -> dict[str, list[int]]:
    """Return mapping of old file path -> deleted semantic line numbers in fix commit."""
    res = run_git(repo_path, ["diff", "--no-ext-diff", "-U0", f"{fix_sha}^", fix_sha])
    deleted: dict[str, list[int]] = {}
    current_file: str | None = None
    old_line = 0

    for raw in res.stdout.splitlines():
        if raw.startswith("--- a/"):
            match = _DIFF_FILE_RE.match(raw)
            current_file = match.group(1) if match else None
            continue
        if raw.startswith("+++ "):
            continue
        hunk = _HUNK_OLD_RE.match(raw)
        if hunk:
            old_line = int(hunk.group(1))
            continue
        if current_file is None:
            continue
        if raw.startswith("-") and not raw.startswith("---"):
            if not _is_non_semantic_line(raw[1:]):
                deleted.setdefault(current_file, []).append(old_line)
            old_line += 1
        elif raw.startswith(" "):
            old_line += 1
    return deleted


def _blame_line(repo_path: Path, rev: str, path: str, line_no: int) -> tuple[str | None, str]:
    res = run_git(
        repo_path,
        [
            "blame",
            "-C",
            "-M",
            "-w",
            "--line-porcelain",
            f"-L{line_no},{line_no}",
            rev,
            "--",
            path,
        ],
        check=False,
    )
    if res.returncode != 0 or not res.stdout:
        return None, ""
    lines = res.stdout.splitlines()
    first = lines[0].split(" ", 1)[0]
    if len(first) != 40:
        return None, ""
    summary = ""
    for item in lines[1:]:
        if item.startswith("summary "):
            summary = item[len("summary ") :].strip()
            break
    return first, summary


def find_introduction_candidates(
    repo_path: Path,
    *,
    repository_id: str,
    defect_id: str,
    fix_commit_sha: str,
) -> list[IntroductionCandidateRecord]:
    """Identify candidate introducing commits using rename/whitespace-aware SZZ blame."""
    safe_fix = validate_git_ref(fix_commit_sha)
    parent_res = run_git(repo_path, ["rev-parse", f"{safe_fix}^"], check=False)
    if parent_res.returncode != 0:
        return []
    parent_sha = parent_res.stdout.strip()

    deleted_map = _extract_deleted_lines(repo_path, safe_fix)
    if not deleted_map:
        return []

    by_sha: dict[str, set[str]] = {}
    counts: dict[str, int] = {}
    summaries: dict[str, str] = {}

    for path, line_nos in deleted_map.items():
        for line_no in line_nos:
            blamed_sha, summary = _blame_line(repo_path, parent_sha, path, line_no)
            if blamed_sha is None:
                continue
            by_sha.setdefault(blamed_sha, set()).add(path)
            counts[blamed_sha] = counts.get(blamed_sha, 0) + 1
            if summary:
                summaries[blamed_sha] = summary

    candidates: list[IntroductionCandidateRecord] = []
    for sha, files in sorted(by_sha.items(), key=lambda kv: (-counts[kv[0]], kv[0])):
        caveats = [
            "Static SZZ blame identifies candidates only, not verified root causes.",
            "Cannot detect bugs caused solely by omitted code or external dependency changes.",
        ]
        if _REFACTOR_PREFIX_RE.match(summaries.get(sha, "")):
            caveats.append(
                "Candidate commit subject suggests refactoring/formatting; "
                "high false-positive risk."
            )
        digest = content_digest(
            {"repo": repository_id, "defect": defect_id, "fix": safe_fix, "cand": sha}
        )
        candidates.append(
            IntroductionCandidateRecord(
                candidate_id=f"inc-{digest[:12]}",
                repository_id=repository_id,
                defect_id=defect_id,
                fix_commit_sha=safe_fix,
                candidate_commit_sha=sha,
                blamed_line_count=counts[sha],
                blamed_files=sorted(files),
                caveats=caveats,
            )
        )
    return candidates
