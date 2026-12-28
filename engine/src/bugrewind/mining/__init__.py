"""Defect evidence mining from commit messages, reverts, releases, and offline records."""

from __future__ import annotations

import json
import re
from pathlib import Path

from pydantic import BaseModel, ConfigDict

from bugrewind.defects import DefectRecord, IssueEvidenceRecord
from bugrewind.history import RevisionRecord

_CLOSING_RE = re.compile(
    r"\b(?P<verb>fix(?:es|ed)?|close[sd]?|resolve[sd]?)\s+(?:GH-|#)(?P<num>\d+)\b",
    re.IGNORECASE,
)
_MENTION_RE = re.compile(r"(?<!\w)(?:GH-|#)(?P<num>\d+)\b", re.IGNORECASE)
_REVERT_SHA_RE = re.compile(r"This reverts commit\s+([0-9a-f]{7,40})", re.IGNORECASE)


class IssueReference(BaseModel):
    """Structured issue/PR reference extracted from a commit message."""

    model_config = ConfigDict(frozen=True)

    issue_number: str
    is_closing_directive: bool
    verb: str | None = None
    commit_sha: str


class RevertReference(BaseModel):
    """Structured revert commit reference."""

    model_config = ConfigDict(frozen=True)

    revert_commit_sha: str
    reverted_sha: str
    subject: str


class MinedEvidenceBundle(BaseModel):
    """Output of mining commit history and optional offline documentary records."""

    model_config = ConfigDict(frozen=True)

    repository_id: str
    issue_references: list[IssueReference]
    reverts: list[RevertReference]
    evidence: list[IssueEvidenceRecord]
    defects: list[DefectRecord]


def extract_issue_references(rev: RevisionRecord) -> list[IssueReference]:
    """Extract closing and non-closing issue references from a commit."""
    text = f"{rev.subject}\n{rev.body}"
    closing_nums: dict[str, str] = {}
    refs: list[IssueReference] = []

    for match in _CLOSING_RE.finditer(text):
        num = match.group("num")
        verb = match.group("verb").lower()
        closing_nums[num] = verb
        refs.append(
            IssueReference(
                issue_number=num,
                is_closing_directive=True,
                verb=verb,
                commit_sha=rev.sha,
            )
        )

    seen_mentions: set[str] = set()
    for match in _MENTION_RE.finditer(text):
        num = match.group("num")
        if num in closing_nums or num in seen_mentions:
            continue
        seen_mentions.add(num)
        refs.append(
            IssueReference(
                issue_number=num,
                is_closing_directive=False,
                commit_sha=rev.sha,
            )
        )
    return refs


def detect_revert(rev: RevisionRecord) -> RevertReference | None:
    """Detect whether a commit explicitly reverts an earlier commit."""
    text = f"{rev.subject}\n{rev.body}"
    match = _REVERT_SHA_RE.search(text)
    if not match:
        return None
    return RevertReference(
        revert_commit_sha=rev.sha,
        reverted_sha=match.group(1),
        subject=rev.subject,
    )


def load_offline_issue_evidence(path: Path, repository_id: str) -> list[IssueEvidenceRecord]:
    """Load offline JSON documentary records preserving original timestamps and missing fields."""
    raw = json.loads(path.read_text(encoding="utf-8"))
    items = raw if isinstance(raw, list) else raw.get("issues", [])
    records: list[IssueEvidenceRecord] = []
    for item in items:
        records.append(
            IssueEvidenceRecord.from_payload(
                repository_id=repository_id,
                source_kind=item.get("source_kind", "github_issue"),
                source_identity=str(item["source_identity"]),
                title=str(item["title"]),
                body=item.get("body"),
                source_url=item.get("source_url"),
                source_revision=item.get("source_revision"),
                publication_timestamp=item.get("publication_timestamp"),
                modification_timestamp=item.get("modification_timestamp"),
                retrieval_status="OFFLINE_IMPORT",
            )
        )
    return records


def mine_defect_evidence(
    repository_id: str,
    revisions: list[RevisionRecord],
    *,
    offline_evidence: list[IssueEvidenceRecord] | None = None,
) -> MinedEvidenceBundle:
    """Mine issue references, reverts, release evidence, and candidate defects."""
    all_refs: list[IssueReference] = []
    reverts: list[RevertReference] = []
    evidence: list[IssueEvidenceRecord] = list(offline_evidence or [])

    for rev in revisions:
        refs = extract_issue_references(rev)
        all_refs.extend(refs)
        revert = detect_revert(rev)
        if revert is not None:
            reverts.append(revert)
            evidence.append(
                IssueEvidenceRecord.from_payload(
                    repository_id=repository_id,
                    source_kind="revert_commit",
                    source_identity=rev.sha,
                    source_revision=rev.sha,
                    title=rev.subject,
                    body=rev.body or None,
                    publication_timestamp=rev.committer_timestamp,
                )
            )
        for tag in rev.tags:
            evidence.append(
                IssueEvidenceRecord.from_payload(
                    repository_id=repository_id,
                    source_kind="release_note",
                    source_identity=tag,
                    source_revision=rev.sha,
                    title=f"Release tag {tag}",
                    body=rev.subject,
                    publication_timestamp=rev.committer_timestamp,
                )
            )

    defects_by_issue: dict[str, list[str]] = {}
    for ref in all_refs:
        if ref.is_closing_directive:
            defects_by_issue.setdefault(ref.issue_number, []).append(ref.commit_sha)

    evidence_by_issue: dict[str, list[IssueEvidenceRecord]] = {}
    for ev in evidence:
        key = ev.source_identity.lstrip("#")
        evidence_by_issue.setdefault(key, []).append(ev)

    defects: list[DefectRecord] = []
    for issue_num, shas in sorted(defects_by_issue.items()):
        linked = evidence_by_issue.get(issue_num, [])
        pub_dates = sorted(ev.publication_timestamp for ev in linked if ev.publication_timestamp)
        defects.append(
            DefectRecord(
                defect_id=f"def-{repository_id}-{issue_num}",
                repository_id=repository_id,
                title=linked[0].title if linked else f"Issue #{issue_num}",
                issue_evidence_ids=[ev.evidence_id for ev in linked],
                candidate_fix_shas=sorted(set(shas)),
                earliest_documented_report_at=pub_dates[0] if pub_dates else None,
                discovery_timestamp=None,  # Never fabricate discovery from report date
            )
        )

    return MinedEvidenceBundle(
        repository_id=repository_id,
        issue_references=all_refs,
        reverts=reverts,
        evidence=evidence,
        defects=defects,
    )
