"""Hybrid retrieval combining SQLite FTS5 BM25 with optional vector embeddings via RRF.

Supports lazy-loaded Sentence-Transformers and FAISS when the optional
``bugrewind[embeddings]`` extra is installed. Never auto-downloads large model weights.
A deterministic hash-based fallback provider is included for offline tests and is
explicitly labeled ``is_semantic=False``.
"""

from __future__ import annotations

import hashlib
import json
import math
import sqlite3
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

from pydantic import BaseModel, ConfigDict

from bugrewind.ai.retrieval import EvidenceIndex, IndexedChunk


class EmbeddingProvider(Protocol):
    """Protocol implemented by semantic and nonsemantic test embedding providers."""

    @property
    def model_name(self) -> str: ...

    @property
    def dimension(self) -> int: ...

    @property
    def is_semantic(self) -> bool: ...

    def embed(self, texts: list[str]) -> list[list[float]]: ...


class HashEmbeddingProvider:
    """Deterministic offline hash-projection embedder strictly labeled nonsemantic."""

    def __init__(self, *, dimension: int = 32) -> None:
        if dimension < 4:
            raise ValueError("dimension must be >= 4")
        self._dim = dimension

    @property
    def model_name(self) -> str:
        return f"nonsemantic-hash-v1-{self._dim}d"

    @property
    def dimension(self) -> int:
        return self._dim

    @property
    def is_semantic(self) -> bool:
        return False

    def _embed_one(self, text: str) -> list[float]:
        vec = [0.0] * self._dim
        for token in text.lower().split():
            digest = hashlib.sha256(token.encode("utf-8")).digest()
            idx = int.from_bytes(digest[:2], "big") % self._dim
            sign = 1.0 if (digest[2] & 1) == 0 else -1.0
            vec[idx] += sign
        norm = math.sqrt(sum(v * v for v in vec))
        if norm > 0:
            vec = [v / norm for v in vec]
        return vec

    def embed(self, texts: list[str]) -> list[list[float]]:
        return [self._embed_one(t) for t in texts]


class OptionalSentenceTransformerProvider:
    """Lazy wrapper around sentence-transformers (no auto-download unless requested)."""

    def __init__(
        self, model_name: str = "all-MiniLM-L6-v2", *, local_files_only: bool = True
    ) -> None:
        try:
            from sentence_transformers import SentenceTransformer  # type: ignore[import-not-found]
        except ImportError as exc:
            raise RuntimeError(
                "Optional dependency 'sentence-transformers' not installed. "
                "Install with: uv sync --extra embeddings"
            ) from exc
        self._model_name = model_name
        self._model = SentenceTransformer(model_name, local_files_only=local_files_only)
        self._dim = int(self._model.get_sentence_embedding_dimension())

    @property
    def model_name(self) -> str:
        return self._model_name

    @property
    def dimension(self) -> int:
        return self._dim

    @property
    def is_semantic(self) -> bool:
        return True

    def embed(self, texts: list[str]) -> list[list[float]]:
        vectors = self._model.encode(texts, normalize_embeddings=True)
        return [list(map(float, row)) for row in vectors]


@dataclass
class _StoredVector:
    chunk: IndexedChunk
    vector: list[float]


class VectorStore:
    """Cosine vector store with optional SQLite persistence and model/dimension validation."""

    def __init__(
        self,
        *,
        model_name: str,
        dimension: int,
        db_path: Path | None = None,
    ) -> None:
        self.model_name = model_name
        self.dimension = dimension
        self._items: dict[str, _StoredVector] = {}
        self._conn: sqlite3.Connection | None = None
        if db_path is not None:
            db_path.parent.mkdir(parents=True, exist_ok=True)
            self._conn = sqlite3.connect(str(db_path))
            self._conn.execute(
                "CREATE TABLE IF NOT EXISTS vector_meta (key TEXT PRIMARY KEY, value TEXT)"
            )
            self._conn.execute(
                """
                CREATE TABLE IF NOT EXISTS vectors (
                    chunk_id TEXT PRIMARY KEY,
                    evidence_id TEXT NOT NULL,
                    repository_id TEXT NOT NULL,
                    defect_id TEXT,
                    source_timestamp TEXT,
                    content TEXT NOT NULL,
                    content_digest TEXT NOT NULL,
                    vector_json TEXT NOT NULL
                )
                """
            )
            meta = dict(self._conn.execute("SELECT key, value FROM vector_meta").fetchall())
            if meta:
                if meta.get("model_name") != model_name:
                    self._conn.close()
                    stored_model = meta.get("model_name")
                    raise ValueError(
                        f"Persisted vector model mismatch: {stored_model!r} != {model_name!r}"
                    )
                if int(meta.get("dimension", "-1")) != dimension:
                    self._conn.close()
                    stored_dim = meta.get("dimension")
                    raise ValueError(
                        f"Persisted vector dimension mismatch: {stored_dim} != {dimension}"
                    )
            else:
                with self._conn:
                    self._conn.execute(
                        "INSERT INTO vector_meta (key, value) VALUES ('model_name', ?)",
                        (model_name,),
                    )
                    self._conn.execute(
                        "INSERT INTO vector_meta (key, value) VALUES ('dimension', ?)",
                        (str(dimension),),
                    )
            rows = self._conn.execute(
                """
                SELECT chunk_id, evidence_id, repository_id, defect_id,
                       source_timestamp, content, content_digest, vector_json
                FROM vectors
                """
            ).fetchall()
            for r in rows:
                ch = IndexedChunk(
                    chunk_id=r[0],
                    evidence_id=r[1],
                    repository_id=r[2],
                    defect_id=r[3],
                    source_timestamp=r[4],
                    content=r[5],
                    content_digest=r[6],
                )
                self._items[ch.chunk_id] = _StoredVector(chunk=ch, vector=json.loads(r[7]))

    def close(self) -> None:
        if self._conn is not None:
            self._conn.close()
            self._conn = None

    def add(self, chunk: IndexedChunk, vector: list[float], *, model_name: str) -> None:
        if model_name != self.model_name:
            raise ValueError(
                f"Embedding model mismatch: store uses {self.model_name!r}, got {model_name!r}"
            )
        if len(vector) != self.dimension:
            raise ValueError(
                f"Embedding dimension mismatch: expected {self.dimension}, got {len(vector)}"
            )
        vec_list = list(vector)
        self._items[chunk.chunk_id] = _StoredVector(chunk=chunk, vector=vec_list)
        if self._conn is not None:
            with self._conn:
                self._conn.execute(
                    """
                    INSERT OR REPLACE INTO vectors
                        (chunk_id, evidence_id, repository_id, defect_id,
                         source_timestamp, content, content_digest, vector_json)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        chunk.chunk_id,
                        chunk.evidence_id,
                        chunk.repository_id,
                        chunk.defect_id,
                        chunk.source_timestamp,
                        chunk.content,
                        chunk.content_digest,
                        json.dumps(vec_list),
                    ),
                )

    def search(
        self, query_vec: list[float], *, limit: int = 10
    ) -> list[tuple[IndexedChunk, float]]:
        if len(query_vec) != self.dimension:
            raise ValueError(
                f"Query dimension mismatch: expected {self.dimension}, got {len(query_vec)}"
            )
        scored: list[tuple[IndexedChunk, float]] = []
        for entry in self._items.values():
            score = sum(a * b for a, b in zip(query_vec, entry.vector, strict=True))
            scored.append((entry.chunk, score))
        scored.sort(key=lambda pair: (-pair[1], pair[0].chunk_id))
        return scored[:limit]


class FusedRetrievalHit(BaseModel):
    """Single hybrid retrieval hit with provenance and fusion score."""

    model_config = ConfigDict(frozen=True)

    chunk: IndexedChunk
    rrf_score: float
    matched_fts: bool
    matched_vector: bool
    embedding_model: str
    is_semantic_embedding: bool


def reciprocal_rank_fusion(
    fts_hits: list[IndexedChunk],
    vec_hits: list[IndexedChunk],
    *,
    k: int = 60,
    embedding_model: str,
    is_semantic_embedding: bool,
    limit: int = 10,
) -> list[FusedRetrievalHit]:
    """Fuse keyword (FTS5) and vector rankings using Reciprocal Rank Fusion."""
    scores: dict[str, float] = {}
    chunks: dict[str, IndexedChunk] = {}
    in_fts: set[str] = set()
    in_vec: set[str] = set()

    for rank, ch in enumerate(fts_hits, start=1):
        chunks[ch.chunk_id] = ch
        in_fts.add(ch.chunk_id)
        scores[ch.chunk_id] = scores.get(ch.chunk_id, 0.0) + 1.0 / (k + rank)

    for rank, ch in enumerate(vec_hits, start=1):
        chunks[ch.chunk_id] = ch
        in_vec.add(ch.chunk_id)
        scores[ch.chunk_id] = scores.get(ch.chunk_id, 0.0) + 1.0 / (k + rank)

    ordered = sorted(scores.items(), key=lambda kv: (-kv[1], kv[0]))[:limit]
    return [
        FusedRetrievalHit(
            chunk=chunks[cid],
            rrf_score=round(score, 6),
            matched_fts=cid in in_fts,
            matched_vector=cid in in_vec,
            embedding_model=embedding_model,
            is_semantic_embedding=is_semantic_embedding,
        )
        for cid, score in ordered
    ]


class HybridRetriever:
    """Combines SQLite FTS5 keyword search with vector search and strict cutoff filtering."""

    def __init__(self, fts_index: EvidenceIndex, provider: EmbeddingProvider) -> None:
        self.fts_index = fts_index
        self.provider = provider
        self.vector_store = VectorStore(
            model_name=provider.model_name,
            dimension=provider.dimension,
        )

    def index_evidence(
        self,
        *,
        evidence_id: str,
        repository_id: str,
        content: str,
        defect_id: str | None = None,
        source_timestamp: str | None = None,
    ) -> IndexedChunk:
        chunk = self.fts_index.index_evidence(
            evidence_id=evidence_id,
            repository_id=repository_id,
            content=content,
            defect_id=defect_id,
            source_timestamp=source_timestamp,
        )
        vec = self.provider.embed([chunk.content])[0]
        self.vector_store.add(chunk, vec, model_name=self.provider.model_name)
        return chunk

    def search(
        self,
        query: str,
        *,
        repository_id: str | None = None,
        cutoff_timestamp: str | None = None,
        limit: int = 10,
    ) -> list[FusedRetrievalHit]:
        from datetime import datetime

        def _parse(ts: str) -> datetime:
            return datetime.fromisoformat(ts.replace("Z", "+00:00"))

        fts_hits = self.fts_index.search(
            query,
            repository_id=repository_id,
            cutoff_timestamp=cutoff_timestamp,
            limit=limit * 2,
        )
        q_vec = self.provider.embed([query])[0]
        raw_vec = self.vector_store.search(q_vec, limit=limit * 3)

        cutoff = _parse(cutoff_timestamp) if cutoff_timestamp else None
        vec_hits: list[IndexedChunk] = []
        for ch, _ in raw_vec:
            if repository_id and ch.repository_id != repository_id:
                continue
            if cutoff is not None and (
                ch.source_timestamp is None or _parse(ch.source_timestamp) > cutoff
            ):
                continue
            vec_hits.append(ch)
            if len(vec_hits) >= limit * 2:
                break

        return reciprocal_rank_fusion(
            fts_hits,
            vec_hits,
            embedding_model=self.provider.model_name,
            is_semantic_embedding=self.provider.is_semantic,
            limit=limit,
        )
