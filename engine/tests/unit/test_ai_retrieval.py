"""Unit tests for M19-M20 local AI diagnostics, FTS5 retrieval, redaction, and cutoffs."""

from __future__ import annotations

from pathlib import Path

from bugrewind.ai.models import check_ollama
from bugrewind.ai.retrieval import EvidenceIndex, redact_secrets, validate_citations


def test_secret_redaction_and_ollama_offline_graceful() -> None:
    redacted = redact_secrets("token=ghp_123456789012345678901234567890")
    assert "ghp_" not in redacted
    assert "[REDACTED_SECRET]" in redacted

    # Unused local port must fail gracefully without raising
    status = check_ollama("http://127.0.0.1:59999", timeout_seconds=0.3)
    assert status.available is False


def test_fts5_retrieval_enforces_temporal_cutoff_and_citations(tmp_path: Path) -> None:
    idx = EvidenceIndex(tmp_path / "rag.sqlite")
    idx.index_evidence(
        evidence_id="ev-jan",
        repository_id="r1",
        content="Expired token validation regression discovered in auth module",
        source_timestamp="2026-01-10T00:00:00Z",
    )
    idx.index_evidence(
        evidence_id="ev-jun",
        repository_id="r1",
        content="Expired token fix commit merged in June",
        source_timestamp="2026-06-25T00:00:00Z",
    )

    # Historical query as of February 2026 MUST NOT leak June fix evidence
    feb_hits = idx.search(
        "expired token", repository_id="r1", cutoff_timestamp="2026-02-01T00:00:00Z"
    )
    assert [h.evidence_id for h in feb_hits] == ["ev-jan"]

    ok = validate_citations(["ev-jan"], {"ev-jan"})
    assert ok.valid is True
    bad = validate_citations(["ev-jan", "ev-fabricated"], {"ev-jan"})
    assert bad.valid is False
    assert bad.invalid_ids == ["ev-fabricated"]
    idx.close()
