"""SQLite FTS5 evidence retrieval with secret redaction and historical cutoff filtering."""

from __future__ import annotations

import re
import sqlite3
from datetime import datetime
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field

from bugrewind.contracts import content_digest

_SECRET_RE = re.compile(
    r"(?i)(?:ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|api[_-]?key\s*[:=]\s*['\"]?[A-Za-z0-9\-_]{12,})"
)


def redact_secrets(text: str) -> str:
    """Redact common API tokens/keys before indexing or report export."""
    return _SECRET_RE.sub("[REDACTED_SECRET]", text)


def _parse_iso(ts: str) -> datetime:
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))


class IndexedChunk(BaseModel):
    """Evidence chunk indexed for keyword/hybrid retrieval with provenance."""

    model_config = ConfigDict(frozen=True)

    chunk_id: str
    evidence_id: str
    repository_id: str
    defect_id: str | None = None
    source_timestamp: str | None = None
    content: str
    content_digest: str


class GroundedCitationCheck(BaseModel):
    """Result of validating AI-emitted evidence citations against retrieved scope."""

    model_config = ConfigDict(frozen=True)

    valid: bool
    cited_ids: list[str]
    invalid_ids: list[str] = Field(default_factory=list)


class EvidenceIndex:
    """Persistent SQLite FTS5 index supporting strict historical cutoff filtering."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(str(db_path))
        self._conn.execute(
            """
            CREATE TABLE IF NOT EXISTS chunks (
                chunk_id TEXT PRIMARY KEY,
                evidence_id TEXT NOT NULL,
                repository_id TEXT NOT NULL,
                defect_id TEXT,
                source_timestamp TEXT,
                content TEXT NOT NULL,
                content_digest TEXT NOT NULL
            )
            """
        )
        self._conn.execute(
            """
            CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts
            USING fts5(chunk_id UNINDEXED, content)
            """
        )

    def close(self) -> None:
        self._conn.close()

    def index_evidence(
        self,
        *,
        evidence_id: str,
        repository_id: str,
        content: str,
        defect_id: str | None = None,
        source_timestamp: str | None = None,
    ) -> IndexedChunk:
        redacted = redact_secrets(content)
        digest = content_digest(
            {"ev": evidence_id, "repo": repository_id, "content": redacted, "ts": source_timestamp}
        )
        chunk_id = f"chk-{digest[:12]}"
        chunk = IndexedChunk(
            chunk_id=chunk_id,
            evidence_id=evidence_id,
            repository_id=repository_id,
            defect_id=defect_id,
            source_timestamp=source_timestamp,
            content=redacted,
            content_digest=digest,
        )
        with self._conn:
            existing = self._conn.execute(
                "SELECT 1 FROM chunks WHERE chunk_id = ?", (chunk_id,)
            ).fetchone()
            if existing is None:
                self._conn.execute(
                    """
                    INSERT INTO chunks
                        (chunk_id, evidence_id, repository_id, defect_id,
                         source_timestamp, content, content_digest)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        chunk.chunk_id,
                        chunk.evidence_id,
                        chunk.repository_id,
                        chunk.defect_id,
                        chunk.source_timestamp,
                        chunk.content,
                        chunk.content_digest,
                    ),
                )
                self._conn.execute(
                    "INSERT INTO chunks_fts (chunk_id, content) VALUES (?, ?)",
                    (chunk.chunk_id, chunk.content),
                )
        return chunk

    def search(
        self,
        query: str,
        *,
        repository_id: str | None = None,
        cutoff_timestamp: str | None = None,
        limit: int = 10,
    ) -> list[IndexedChunk]:
        """Search indexed chunks while strictly enforcing historical knowledge cutoff."""
        cutoff = _parse_iso(cutoff_timestamp) if cutoff_timestamp else None
        rows = self._conn.execute(
            """
            SELECT c.chunk_id, c.evidence_id, c.repository_id, c.defect_id,
                   c.source_timestamp, c.content, c.content_digest
            FROM chunks_fts f
            JOIN chunks c ON c.chunk_id = f.chunk_id
            WHERE chunks_fts MATCH ?
            ORDER BY bm25(chunks_fts)
            LIMIT ?
            """,
            (query, limit * 5),
        ).fetchall()
        results: list[IndexedChunk] = []
        for row in rows:
            if repository_id and row[2] != repository_id:
                continue
            if cutoff is not None:
                if row[4] is None:
                    continue
                if _parse_iso(row[4]) > cutoff:
                    continue
            results.append(
                IndexedChunk(
                    chunk_id=row[0],
                    evidence_id=row[1],
                    repository_id=row[2],
                    defect_id=row[3],
                    source_timestamp=row[4],
                    content=row[5],
                    content_digest=row[6],
                )
            )
            if len(results) >= limit:
                break
        return results


def validate_citations(
    cited_evidence_ids: list[str],
    allowed_evidence_ids: set[str],
) -> GroundedCitationCheck:
    """Reject fabricated or out-of-scope evidence citations."""
    invalid = sorted({cid for cid in cited_evidence_ids if cid not in allowed_evidence_ids})
    return GroundedCitationCheck(
        valid=not invalid,
        cited_ids=list(cited_evidence_ids),
        invalid_ids=invalid,
    )
