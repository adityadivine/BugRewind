"""Integration tests exercising real LangChain Runnable and LangGraph StateGraph runtimes."""

from __future__ import annotations

from pathlib import Path

from bugrewind.ai.chains import build_explanation_chain
from bugrewind.ai.retrieval import EvidenceIndex
from bugrewind.ai.workflow import build_investigation_graph


def test_langchain_chain_grounds_citations_and_abstains_when_empty(tmp_path: Path) -> None:
    idx = EvidenceIndex(tmp_path / "lc.sqlite")
    idx.index_evidence(
        evidence_id="ev-10",
        repository_id="r1",
        content="Authentication clock skew allows expired tokens",
        source_timestamp="2026-01-12T00:00:00Z",
    )
    chain = build_explanation_chain(idx)

    grounded = chain.invoke(
        {"query": "clock skew", "repository_id": "r1", "cutoff_timestamp": "2026-02-01T00:00:00Z"}
    )
    assert grounded.abstained is False
    assert grounded.cited_evidence_ids == ["ev-10"]
    assert grounded.invalid_citations == []

    empty = chain.invoke({"query": "nonexistent quantum bug", "repository_id": "r1"})
    assert empty.abstained is True
    assert empty.epistemic_category == "UNKNOWN"
    idx.close()


def test_langgraph_workflow_routes_and_pauses_for_approval(tmp_path: Path) -> None:
    idx = EvidenceIndex(tmp_path / "lg.sqlite")
    idx.index_evidence(
        evidence_id="ev-20",
        repository_id="r1",
        content="Cache invalidation returns stale value after eviction",
        source_timestamp="2026-03-01T00:00:00Z",
    )
    graph = build_investigation_graph(idx)

    found = graph.invoke(
        {"query": "cache invalidation", "repository_id": "r1", "max_steps": 5},
        config={"configurable": {"thread_id": "t-found"}},
    )
    assert found["status"] == "complete"
    assert found["approval_required"] is False
    assert found["cited_ids"] == ["ev-20"]
    assert found["invalid_citations"] == []

    paused = graph.invoke(
        {"query": "missing evidence topic", "repository_id": "r1", "max_steps": 5},
        config={"configurable": {"thread_id": "t-pause"}},
    )
    assert paused["status"] == "paused_for_approval"
    assert paused["approval_required"] is True
    assert paused["proposal"] is not None
    idx.close()
