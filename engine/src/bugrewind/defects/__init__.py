"""Canonical defect and documentary issue-evidence models."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Literal

from pydantic import Field

from bugrewind.contracts import ContractModel, EpistemicCategory, content_digest

RetrievalStatus = Literal["RETRIEVED", "OFFLINE_IMPORT", "MISSING", "REDACTED", "UNAVAILABLE"]
EvidenceSourceKind = Literal[
    "github_issue",
    "pull_request",
    "commit_message",
    "release_note",
    "changelog",
    "revert_commit",
    "documentation",
]


class IssueEvidenceRecord(ContractModel):
    """Documentary defect evidence preserving distinct historical timestamps."""

    evidence_id: str
    repository_id: str
    source_kind: EvidenceSourceKind
    source_identity: str
    source_url: str | None = None
    source_revision: str | None = None
    title: str
    body: str | None = None
    publication_timestamp: str | None = None
    modification_timestamp: str | None = None
    acquisition_timestamp: str = Field(
        default_factory=lambda: datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    )
    retrieval_status: RetrievalStatus = "RETRIEVED"
    epistemic_category: EpistemicCategory = EpistemicCategory.DOCUMENTED
    source_digest: str
    updated_after_fix: bool = False

    @classmethod
    def from_payload(
        cls,
        *,
        repository_id: str,
        source_kind: EvidenceSourceKind,
        source_identity: str,
        title: str,
        body: str | None = None,
        source_url: str | None = None,
        source_revision: str | None = None,
        publication_timestamp: str | None = None,
        modification_timestamp: str | None = None,
        retrieval_status: RetrievalStatus = "RETRIEVED",
    ) -> IssueEvidenceRecord:
        digest = content_digest(
            {
                "repo": repository_id,
                "kind": source_kind,
                "id": source_identity,
                "rev": source_revision,
                "title": title,
                "body": body,
                "pub": publication_timestamp,
                "mod": modification_timestamp,
            }
        )
        return cls(
            evidence_id=f"iev-{digest[:12]}",
            repository_id=repository_id,
            source_kind=source_kind,
            source_identity=source_identity,
            source_url=source_url,
            source_revision=source_revision,
            title=title,
            body=body,
            publication_timestamp=publication_timestamp,
            modification_timestamp=modification_timestamp,
            retrieval_status=retrieval_status,
            source_digest=digest,
        )


class DefectRecord(ContractModel):
    """Defect investigation record separating introduction, discovery, reporting, and repair."""

    defect_id: str
    repository_id: str
    title: str
    issue_evidence_ids: list[str] = Field(default_factory=list)
    candidate_fix_shas: list[str] = Field(default_factory=list)
    earliest_documented_report_at: str | None = None
    discovery_timestamp: str | None = None  # Never fabricated from report date
    epistemic_category: EpistemicCategory = EpistemicCategory.DOCUMENTED
