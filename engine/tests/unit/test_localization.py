"""Unit tests for M10 nonmonotonic-safe transition localization."""

from __future__ import annotations

import pytest

from bugrewind.detectability import MatrixCell
from bugrewind.localization import bounded_bisect_next_index, localize_transitions


def _cells(pairs: list[tuple[str, str]]) -> list[MatrixCell]:
    return [MatrixCell(test_id="t1", revision=rev, status=st) for rev, st in pairs]  # type: ignore[arg-type]


def test_exact_adjacent_and_interval_transitions() -> None:
    adj = localize_transitions(
        "t1",
        _cells([("r1", "PASS"), ("r2", "MATCHING_REGRESSION_FAILURE")]),
    )
    assert adj.classification == "EXACT_ADJACENT_OBSERVED_TRANSITION"
    assert adj.is_nonmonotonic is False

    gap = localize_transitions(
        "t1",
        _cells([("r1", "PASS"), ("r2", "UNTESTED"), ("r3", "MATCHING_REGRESSION_FAILURE")]),
    )
    assert gap.classification == "CANDIDATE_TRANSITION_INTERVAL"


def test_nonmonotonic_history_detected_and_bisect_requires_assumption() -> None:
    nm = localize_transitions(
        "t1",
        _cells(
            [
                ("r1", "PASS"),
                ("r2", "MATCHING_REGRESSION_FAILURE"),
                ("r3", "PASS"),
                ("r4", "MATCHING_REGRESSION_FAILURE"),
            ]
        ),
    )
    assert nm.classification == "NONMONOTONIC"
    assert nm.is_nonmonotonic is True
    assert len(nm.transitions) == 3

    with pytest.raises(ValueError, match="monotonic_assumed"):
        bounded_bisect_next_index(0, 10, monotonic_assumed=False)
    assert bounded_bisect_next_index(0, 10, monotonic_assumed=True) == 5
