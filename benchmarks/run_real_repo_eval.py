"""Read-only archaeological evaluation against a real local Git repository.

Never executes untrusted repository code. Clearly labels results as
``REAL_REPO_READ_ONLY_STATIC`` so they are never conflated with isolated
container transplantation experiments or synthetic fixtures.
"""

from __future__ import annotations

import json
import sys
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


def main() -> None:
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(".")
    result = evaluate_real_repo(target)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
