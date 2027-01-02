"""Read-only archaeological evaluation against one or more real local Git repositories.

Never executes untrusted repository code. Clearly labels results as
``REAL_REPO_READ_ONLY_STATIC`` so they are never conflated with isolated
container transplantation experiments or synthetic fixtures.
"""

from __future__ import annotations

import argparse
import json
import time
from pathlib import Path

from bugrewind.associations import classify_fix_commit
from bugrewind.history import scan_history
from bugrewind.introduction import find_introduction_candidates
from bugrewind.mining import mine_defect_evidence
from bugrewind.repositories import inspect_local_repository


def evaluate_real_repo(repo_path: Path, *, max_commits: int = 100) -> dict[str, object]:
    t0 = time.perf_counter()
    info = inspect_local_repository(repo_path)
    scan = scan_history(repo_path, max_commits=max_commits, mode="first_parent")
    mined = mine_defect_evidence(info.repository_id, scan.revisions)

    fix_counts: dict[str, int] = {}
    szz_candidates_total = 0
    szz_inspected_fixes = 0

    for rev in scan.revisions:
        assoc = classify_fix_commit(
            repository_id=info.repository_id,
            defect_id="real-repo-scan",
            issue_number=None,
            rev=rev,
            touches_production_code=True,
        )
        fix_counts[assoc.classification] = fix_counts.get(assoc.classification, 0) + 1
        if assoc.classification in {"DOCUMENTED_FIX", "CANDIDATE_FIX"} and szz_inspected_fixes < 5:
            szz_inspected_fixes += 1
            cands = find_introduction_candidates(
                repo_path,
                repository_id=info.repository_id,
                defect_id="real-repo-scan",
                fix_commit_sha=rev.sha,
            )
            szz_candidates_total += len(cands)

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
    return {
        "dataset_scope": "REAL_REPO_READ_ONLY_STATIC",
        "untrusted_code_executed": False,
        "repository": {
            "name": info.name,
            "repository_id": info.repository_id,
            "default_branch": info.default_branch,
            "head_commit": info.head_commit,
            "is_shallow": info.is_shallow,
        },
        "history_scan": {
            "mode": scan.mode,
            "commits_scanned": len(scan.revisions),
            "truncated": scan.truncated,
            "scan_digest": scan.scan_digest,
        },
        "mining": {
            "issue_references_found": len(mined.issue_references),
            "reverts_found": len(mined.reverts),
            "release_evidence_count": sum(
                1 for e in mined.evidence if e.source_kind == "release_note"
            ),
            "candidate_defects_from_closing_refs": len(mined.defects),
        },
        "fix_classifications": dict(sorted(fix_counts.items())),
        "szz_sample": {
            "fixes_inspected": szz_inspected_fixes,
            "candidate_commits_found": szz_candidates_total,
            "note": "Static SZZ candidates are not verified root causes.",
        },
        "elapsed_ms": elapsed_ms,
    }


def evaluate_multiple_repos(repo_paths: list[Path], *, max_commits: int = 100) -> dict[str, object]:
    """Evaluate multiple local repositories read-only and return aggregate summary."""
    results = [evaluate_real_repo(p, max_commits=max_commits) for p in repo_paths]
    total_commits = sum(int(r["history_scan"]["commits_scanned"]) for r in results)  # type: ignore[index]
    total_issues = sum(int(r["mining"]["issue_references_found"]) for r in results)  # type: ignore[index]
    total_reverts = sum(int(r["mining"]["reverts_found"]) for r in results)  # type: ignore[index]
    total_szz_fixes = sum(int(r["szz_sample"]["fixes_inspected"]) for r in results)  # type: ignore[index]
    total_szz_cands = sum(int(r["szz_sample"]["candidate_commits_found"]) for r in results)  # type: ignore[index]
    return {
        "dataset_scope": "REAL_REPO_READ_ONLY_STATIC",
        "untrusted_code_executed": False,
        "repositories_evaluated": len(results),
        "max_commits_per_repo": max_commits,
        "aggregates": {
            "total_commits_scanned": total_commits,
            "total_issue_references_found": total_issues,
            "total_reverts_found": total_reverts,
            "total_szz_fixes_inspected": total_szz_fixes,
            "total_szz_candidates_found": total_szz_cands,
        },
        "repositories": results,
    }


def format_markdown_summary(report: dict[str, object]) -> str:
    """Format a multi-repo read-only evaluation report as a Markdown table."""
    lines = [
        "# Real Repository Evaluation Summary",
        "",
        f"- **Dataset scope:** `{report['dataset_scope']}`",
        f"- **Untrusted code executed:** `{report['untrusted_code_executed']}`",
        f"- **Repositories evaluated:** {report['repositories_evaluated']}",
        "",
        (
            "| Repository | Commits scanned | Issue refs | Reverts "
            "| SZZ fixes | SZZ candidates | Elapsed (ms) |"
        ),
        "|---|---:|---:|---:|---:|---:|---:|",
    ]
    for r in report["repositories"]:  # type: ignore[attr-defined]
        lines.append(
            f"| {r['repository']['name']} "
            f"| {r['history_scan']['commits_scanned']} "
            f"| {r['mining']['issue_references_found']} "
            f"| {r['mining']['reverts_found']} "
            f"| {r['szz_sample']['fixes_inspected']} "
            f"| {r['szz_sample']['candidate_commits_found']} "
            f"| {r['elapsed_ms']} |"
        )
    lines.append("")
    lines.append(
        "> Static SZZ candidates are not verified root causes. "
        "No untrusted repository code was executed."
    )
    return "\n".join(lines) + "\n"


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Read-only archaeological evaluation across one or more local Git repositories."
    )
    parser.add_argument(
        "repos",
        nargs="*",
        default=["."],
        help="Paths to local Git repositories (default: current directory).",
    )
    parser.add_argument("--max-commits", type=int, default=100, help="Max commits per repo.")
    parser.add_argument("--output", type=Path, default=None, help="Optional JSON output path.")
    parser.add_argument(
        "--markdown", type=Path, default=None, help="Optional Markdown output path."
    )
    args = parser.parse_args()

    repo_paths = [Path(p) for p in args.repos]
    if len(repo_paths) == 1:
        single = evaluate_real_repo(repo_paths[0], max_commits=args.max_commits)
        output_text = json.dumps(single, indent=2)
        if args.output:
            args.output.write_text(output_text, encoding="utf-8")
        if args.markdown:
            wrapped = evaluate_multiple_repos(repo_paths, max_commits=args.max_commits)
            args.markdown.write_text(format_markdown_summary(wrapped), encoding="utf-8")
        print(output_text)
        return

    report = evaluate_multiple_repos(repo_paths, max_commits=args.max_commits)
    output_text = json.dumps(report, indent=2)
    if args.output:
        args.output.write_text(output_text, encoding="utf-8")
    if args.markdown:
        args.markdown.write_text(format_markdown_summary(report), encoding="utf-8")
    print(output_text)


if __name__ == "__main__":
    main()
