"""Unit tests for M03 defect evidence mining."""

from __future__ import annotations

import json
from pathlib import Path

from bugrewind.history import RevisionRecord
from bugrewind.mining import (
    detect_revert,
    extract_issue_references,
    load_offline_issue_evidence,
    mine_defect_evidence,
)


def _rev(sha: str, subject: str, body: str = "", tags: list[str] | None = None) -> RevisionRecord:
    return RevisionRecord(
        sha=sha,
        parents=["0" * 40],
        is_merge=False,
        author_name="Dev",
        author_email="dev@example.com",
        author_timestamp="2026-01-10T00:00:00Z",
        committer_timestamp="2026-01-10T00:00:00Z",
        subject=subject,
        body=body,
        tags=tags or [],
    )


def test_extracts_closing_vs_non_closing_references() -> None:
    rev = _rev("a" * 40, "fix(auth): validate expiry", "Fixes #42. Related to #19.")
    refs = extract_issue_references(rev)
    closing = {r.issue_number for r in refs if r.is_closing_directive}
    mentions = {r.issue_number for r in refs if not r.is_closing_directive}
    assert closing == {"42"}
    assert mentions == {"19"}


def test_detects_revert_commits() -> None:
    reverted = "b" * 40
    rev = _rev("c" * 40, 'Revert "bad change"', f"This reverts commit {reverted}.")
    ref = detect_revert(rev)
    assert ref is not None
    assert ref.reverted_sha == reverted


def test_preserves_distinct_timestamps_and_missing_discovery(tmp_path: Path) -> None:
    offline = tmp_path / "issues.json"
    offline.write_text(
        json.dumps(
            [
                {
                    "source_identity": "42",
                    "title": "Token accepted after expiry",
                    "body": "Original report",
                    "publication_timestamp": "2026-01-05T12:00:00Z",
                    "modification_timestamp": "2026-01-20T09:00:00Z",
                }
            ]
        ),
        encoding="utf-8",
    )
    loaded = load_offline_issue_evidence(offline, "repo-1")
    assert len(loaded) == 1
    assert loaded[0].publication_timestamp == "2026-01-05T12:00:00Z"
    assert loaded[0].modification_timestamp == "2026-01-20T09:00:00Z"
    assert loaded[0].retrieval_status == "OFFLINE_IMPORT"

    bundle = mine_defect_evidence(
        "repo-1",
        [_rev("a" * 40, "fix: expiry check (Fixes #42)", tags=["v1.2"])],
        offline_evidence=loaded,
    )
    assert len(bundle.defects) == 1
    defect = bundle.defects[0]
    assert defect.earliest_documented_report_at == "2026-01-05T12:00:00Z"
    # Discovery timestamp must never be invented from report date
    assert defect.discovery_timestamp is None
    assert any(ev.source_kind == "release_note" for ev in bundle.evidence)
