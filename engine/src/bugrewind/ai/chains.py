"""Real LangChain grounded explanation chain with strict citation validation."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnableLambda
from pydantic import BaseModel, ConfigDict, Field

from bugrewind.ai.retrieval import EvidenceIndex, IndexedChunk, validate_citations
from bugrewind.contracts import EpistemicCategory


class GroundedExplanation(BaseModel):
    """Structured explanation output enforcing epistemic honesty and citations."""

    model_config = ConfigDict(frozen=True)

    query: str
    summary: str
    cited_evidence_ids: list[str] = Field(default_factory=list)
    invalid_citations: list[str] = Field(default_factory=list)
    abstained: bool = False
    provider_label: str = "deterministic_test_provider"
    epistemic_category: EpistemicCategory = EpistemicCategory.AI_INTERPRETATION


EXPLANATION_PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "You are a conservative software archaeology assistant. "
            "Cite ONLY provided evidence IDs. Distinguish observations from inference. "
            "Abstain when evidence is insufficient.",
        ),
        ("human", "Query: {query}\nCutoff: {cutoff}\nEvidence:\n{evidence_text}"),
    ]
)


def build_explanation_chain(
    index: EvidenceIndex,
    *,
    summarizer: Callable[[str, list[IndexedChunk]], tuple[str, list[str]]] | None = None,
    provider_label: str = "deterministic_test_provider",
) -> RunnableLambda[dict[str, Any], GroundedExplanation]:
    """Build a real LangChain Runnable pipeline grounded in SQLite FTS5 evidence."""

    def _run(inputs: dict[str, Any]) -> GroundedExplanation:
        query = str(inputs["query"])
        repository_id = inputs.get("repository_id")
        cutoff = inputs.get("cutoff_timestamp")
        chunks = index.search(
            query,
            repository_id=repository_id,
            cutoff_timestamp=cutoff,
            limit=int(inputs.get("limit", 5)),
        )
        if not chunks:
            return GroundedExplanation(
                query=query,
                summary="Insufficient evidence within the selected scope and cutoff to answer.",
                abstained=True,
                provider_label=provider_label,
                epistemic_category=EpistemicCategory.UNKNOWN,
            )

        evidence_text = "\n".join(f"[{c.evidence_id}] {c.content}" for c in chunks)
        # Render prompt through real LangChain ChatPromptTemplate
        _ = EXPLANATION_PROMPT.invoke(
            {"query": query, "cutoff": cutoff or "none", "evidence_text": evidence_text}
        )

        if summarizer is not None:
            summary, cited = summarizer(query, chunks)
        else:
            cited = [c.evidence_id for c in chunks]
            summary = f"Found {len(chunks)} evidence item(s) matching '{query}': " + "; ".join(
                f"[{c.evidence_id}] {c.content[:120]}" for c in chunks
            )

        check = validate_citations(cited, {c.evidence_id for c in chunks})
        return GroundedExplanation(
            query=query,
            summary=summary,
            cited_evidence_ids=[cid for cid in cited if cid not in check.invalid_ids],
            invalid_citations=check.invalid_ids,
            abstained=False,
            provider_label=provider_label,
            epistemic_category=EpistemicCategory.AI_INTERPRETATION,
        )

    return RunnableLambda(_run)
