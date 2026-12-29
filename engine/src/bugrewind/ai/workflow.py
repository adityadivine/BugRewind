"""Real LangGraph bounded investigation workflow with checkpointing and approval pause."""

from __future__ import annotations

from typing import Any, Literal, TypedDict

from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph

from bugrewind.ai.retrieval import EvidenceIndex, validate_citations


class InvestigationState(TypedDict, total=False):
    """Typed state carried across LangGraph nodes and checkpoints."""

    query: str
    repository_id: str
    cutoff_timestamp: str | None
    steps_taken: int
    max_steps: int
    retrieved_ids: list[str]
    retrieved_texts: list[str]
    cited_ids: list[str]
    invalid_citations: list[str]
    proposal: str | None
    approval_required: bool
    report: str
    status: Literal["complete", "paused_for_approval", "insufficient_evidence"]


def build_investigation_graph(
    index: EvidenceIndex,
    *,
    checkpointer: Any | None = None,
) -> Any:
    """Compile a real LangGraph StateGraph with bounded steps and human-approval pause.

    Pass a durable checkpointer (e.g. ``SqliteSaver``) to persist state across restarts;
    defaults to ``MemorySaver()`` when omitted.
    """

    def retrieve_evidence(state: InvestigationState) -> dict[str, Any]:
        chunks = index.search(
            state["query"],
            repository_id=state.get("repository_id"),
            cutoff_timestamp=state.get("cutoff_timestamp"),
            limit=5,
        )
        return {
            "steps_taken": state.get("steps_taken", 0) + 1,
            "retrieved_ids": [c.evidence_id for c in chunks],
            "retrieved_texts": [c.content for c in chunks],
        }

    def route_after_retrieval(
        state: InvestigationState,
    ) -> Literal["propose_experiment", "synthesize_report"]:
        if not state.get("retrieved_ids"):
            return "propose_experiment"
        return "synthesize_report"

    def propose_experiment(state: InvestigationState) -> dict[str, Any]:
        return {
            "steps_taken": state.get("steps_taken", 0) + 1,
            "proposal": (
                f"Insufficient indexed evidence for '{state['query']}'. "
                "Proposed bounded experiment plan (human approval required before execution)."
            ),
            "approval_required": True,
            "status": "paused_for_approval",
            "report": "Paused pending explicit human approval of proposed experiment.",
            "cited_ids": [],
            "invalid_citations": [],
        }

    def synthesize_report(state: InvestigationState) -> dict[str, Any]:
        ids = state.get("retrieved_ids", [])
        return {
            "steps_taken": state.get("steps_taken", 0) + 1,
            "cited_ids": list(ids),
            "approval_required": False,
            "status": "complete",
            "report": (
                f"Grounded report for '{state['query']}' citing "
                f"{len(ids)} evidence item(s): {', '.join(ids)}."
            ),
        }

    def check_citations(state: InvestigationState) -> dict[str, Any]:
        check = validate_citations(
            state.get("cited_ids", []),
            set(state.get("retrieved_ids", [])),
        )
        return {"invalid_citations": check.invalid_ids}

    builder: StateGraph[InvestigationState] = StateGraph(InvestigationState)
    builder.add_node("retrieve_evidence", retrieve_evidence)
    builder.add_node("propose_experiment", propose_experiment)
    builder.add_node("synthesize_report", synthesize_report)
    builder.add_node("validate_citations", check_citations)

    builder.add_edge(START, "retrieve_evidence")
    builder.add_conditional_edges(
        "retrieve_evidence",
        route_after_retrieval,
        {
            "propose_experiment": "propose_experiment",
            "synthesize_report": "synthesize_report",
        },
    )
    builder.add_edge("propose_experiment", "validate_citations")
    builder.add_edge("synthesize_report", "validate_citations")
    builder.add_edge("validate_citations", END)

    saver = checkpointer if checkpointer is not None else MemorySaver()
    return builder.compile(checkpointer=saver)
