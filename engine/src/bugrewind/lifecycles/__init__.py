"""Defect lifecycle evidence graph with strict hindsight cutoff filtering."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import Field

from bugrewind.contracts import ContractModel, EpistemicCategory, content_digest

LifecycleEventType = Literal[
    "CANDIDATE_INTRODUCTION",
    "OBSERVED_DETECTABILITY",
    "DISCOVERY",
    "REPORT_CREATED",
    "REPORT_UPDATED",
    "FIX_COMMIT",
    "RELEASE_PUBLICATION",
    "REGRESSION_TEST_INTRO",
    "REVERT",
    "FOLLOW_UP_FIX",
]


def _parse_iso(ts: str) -> datetime:
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))


class LifecycleEvent(ContractModel):
    """Independent defect lifecycle event preserving distinct timestamps and provenance."""

    event_id: str
    repository_id: str
    defect_id: str
    event_type: LifecycleEventType
    source_timestamp: str | None = None
    publication_timestamp: str | None = None
    observation_timestamp: str | None = None
    acquisition_timestamp: str | None = None
    revision: str | None = None
    evidence_ids: list[str] = Field(default_factory=list)
    epistemic_category: EpistemicCategory
    summary: str = ""

    @classmethod
    def create(
        cls,
        *,
        repository_id: str,
        defect_id: str,
        event_type: LifecycleEventType,
        epistemic_category: EpistemicCategory,
        source_timestamp: str | None = None,
        publication_timestamp: str | None = None,
        observation_timestamp: str | None = None,
        acquisition_timestamp: str | None = None,
        revision: str | None = None,
        evidence_ids: list[str] | None = None,
        summary: str = "",
    ) -> LifecycleEvent:
        digest = content_digest(
            {
                "repo": repository_id,
                "defect": defect_id,
                "type": event_type,
                "src": source_timestamp,
                "pub": publication_timestamp,
                "obs": observation_timestamp,
                "rev": revision,
                "summary": summary,
            }
        )
        return cls(
            event_id=f"lce-{digest[:12]}",
            repository_id=repository_id,
            defect_id=defect_id,
            event_type=event_type,
            source_timestamp=source_timestamp,
            publication_timestamp=publication_timestamp,
            observation_timestamp=observation_timestamp,
            acquisition_timestamp=acquisition_timestamp,
            revision=revision,
            evidence_ids=list(evidence_ids or []),
            epistemic_category=epistemic_category,
            summary=summary,
        )


class DefectLifecycleGraph(ContractModel):
    """Reconstructed defect lifecycle preserving chronological order and unknowns."""

    defect_id: str
    events: list[LifecycleEvent]
    unknown_events: list[LifecycleEventType] = Field(default_factory=list)


def build_lifecycle_graph(defect_id: str, events: list[LifecycleEvent]) -> DefectLifecycleGraph:
    """Sort lifecycle events by their historical timestamp without inventing missing events."""

    def sort_key(ev: LifecycleEvent) -> tuple[int, str, str]:
        ts = ev.source_timestamp or ev.publication_timestamp or ""
        return (1 if not ts else 0, ts, ev.event_id)

    ordered = sorted(events, key=sort_key)
    present = {ev.event_type for ev in ordered}
    unknown: list[LifecycleEventType] = []
    if "DISCOVERY" not in present:
        unknown.append("DISCOVERY")
    if "REPORT_CREATED" not in present:
        unknown.append("REPORT_CREATED")
    return DefectLifecycleGraph(defect_id=defect_id, events=ordered, unknown_events=unknown)


def events_available_at(graph: DefectLifecycleGraph, cutoff_timestamp: str) -> list[LifecycleEvent]:
    """Return strictly the documentary/source events knowable at or before cutoff_timestamp.

    Retrospective experiments (`OBSERVED_DETECTABILITY`) performed later are excluded
    unless their observation_timestamp itself is <= cutoff_timestamp.
    """
    cutoff = _parse_iso(cutoff_timestamp)
    available: list[LifecycleEvent] = []
    for ev in graph.events:
        if ev.event_type == "OBSERVED_DETECTABILITY":
            ts = ev.observation_timestamp
        else:
            ts = ev.publication_timestamp or ev.source_timestamp
        if ts is None:
            continue
        if _parse_iso(ts) <= cutoff:
            available.append(ev)
    return available
