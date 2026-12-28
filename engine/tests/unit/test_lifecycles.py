"""Unit tests for M11 defect lifecycle reconstruction and hindsight isolation."""

from __future__ import annotations

from bugrewind.contracts import EpistemicCategory
from bugrewind.lifecycles import LifecycleEvent, build_lifecycle_graph, events_available_at


def test_lifecycle_preserves_unknown_discovery_and_blocks_hindsight_leakage() -> None:
    events = [
        LifecycleEvent.create(
            repository_id="r1",
            defect_id="d1",
            event_type="FIX_COMMIT",
            epistemic_category=EpistemicCategory.DOCUMENTED,
            source_timestamp="2026-06-25T00:00:00Z",
            revision="fix-sha",
        ),
        LifecycleEvent.create(
            repository_id="r1",
            defect_id="d1",
            event_type="REPORT_CREATED",
            epistemic_category=EpistemicCategory.DOCUMENTED,
            publication_timestamp="2026-06-20T00:00:00Z",
        ),
        LifecycleEvent.create(
            repository_id="r1",
            defect_id="d1",
            event_type="OBSERVED_DETECTABILITY",
            epistemic_category=EpistemicCategory.EXPERIMENTAL_FINDING,
            source_timestamp="2026-01-15T00:00:00Z",  # target rev date
            observation_timestamp="2026-12-29T00:00:00Z",  # performed today
            revision="old-sha",
        ),
    ]
    graph = build_lifecycle_graph("d1", events)
    assert "DISCOVERY" in graph.unknown_events

    # As of February 2026, neither the June report, June fix, nor December experiment existed.
    feb_events = events_available_at(graph, "2026-02-01T00:00:00Z")
    assert feb_events == []

    # As of June 22, 2026, only the report was knowable.
    jun_events = events_available_at(graph, "2026-06-22T00:00:00Z")
    assert [e.event_type for e in jun_events] == ["REPORT_CREATED"]
