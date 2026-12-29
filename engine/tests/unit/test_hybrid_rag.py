"""Unit tests for M28 hybrid retrieval, RRF fusion, dimension validation, and cutoffs."""

from __future__ import annotations

from pathlib import Path

import pytest

from bugrewind.ai.hybrid import (
    HashEmbeddingProvider,
    HybridRetriever,
    VectorStore,
    reciprocal_rank_fusion,
)
from bugrewind.ai.retrieval import EvidenceIndex, IndexedChunk


def test_hash_provider_labeled_nonsemantic_and_dimension_checked() -> None:
    provider = HashEmbeddingProvider(dimension=16)
    assert provider.is_semantic is False
    assert "nonsemantic" in provider.model_name

    store = VectorStore(model_name=provider.model_name, dimension=16)
    chunk = IndexedChunk(
        chunk_id="c1",
        evidence_id="ev1",
        repository_id="r1",
        content="expired token",
        content_digest="0" * 64,
    )
    with pytest.raises(ValueError, match="dimension mismatch"):
        store.add(chunk, [1.0, 0.0], model_name=provider.model_name)
    with pytest.raises(ValueError, match="model mismatch"):
        store.add(chunk, [0.0] * 16, model_name="other-model")


def test_vector_store_persists_and_validates_on_reopen(tmp_path: Path) -> None:
    db = tmp_path / "vectors.sqlite"
    provider = HashEmbeddingProvider(dimension=16)
    chunk = IndexedChunk(
        chunk_id="c-persist",
        evidence_id="ev-p1",
        repository_id="r1",
        content="cache invalidation bug",
        content_digest="1" * 64,
    )
    store1 = VectorStore(model_name=provider.model_name, dimension=16, db_path=db)
    vec = provider.embed([chunk.content])[0]
    store1.add(chunk, vec, model_name=provider.model_name)
    store1.close()

    store2 = VectorStore(model_name=provider.model_name, dimension=16, db_path=db)
    hits = store2.search(vec, limit=1)
    assert len(hits) == 1
    assert hits[0][0].evidence_id == "ev-p1"
    store2.close()

    with pytest.raises(ValueError, match="model mismatch"):
        VectorStore(model_name="different-model", dimension=16, db_path=db)
    with pytest.raises(ValueError, match="dimension mismatch"):
        VectorStore(model_name=provider.model_name, dimension=32, db_path=db)


def test_hybrid_retriever_fuses_and_blocks_future_evidence(tmp_path: Path) -> None:
    idx = EvidenceIndex(tmp_path / "hybrid.sqlite")
    provider = HashEmbeddingProvider(dimension=16)
    retriever = HybridRetriever(idx, provider)

    retriever.index_evidence(
        evidence_id="ev-jan",
        repository_id="r1",
        content="Expired token validation failure in auth module",
        source_timestamp="2026-01-10T00:00:00Z",
    )
    retriever.index_evidence(
        evidence_id="ev-jun",
        repository_id="r1",
        content="Expired token validation fix merged in June",
        source_timestamp="2026-06-25T00:00:00Z",
    )

    hits = retriever.search(
        "expired token",
        repository_id="r1",
        cutoff_timestamp="2026-02-01T00:00:00Z",
    )
    assert [h.chunk.evidence_id for h in hits] == ["ev-jan"]
    assert hits[0].is_semantic_embedding is False
    assert hits[0].matched_fts is True
    assert hits[0].matched_vector is True

    # RRF sanity check
    fused = reciprocal_rank_fusion(
        [hits[0].chunk],
        [hits[0].chunk],
        embedding_model=provider.model_name,
        is_semantic_embedding=False,
    )
    assert fused[0].rrf_score == round(2.0 / 61.0, 6)
    idx.close()
