"""Nonmonotonic-safe retrospective behavioural transition localization."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from bugrewind.contracts import ContractModel, EpistemicCategory
from bugrewind.detectability import MatrixCell

TransitionClassification = Literal[
    "EXACT_ADJACENT_OBSERVED_TRANSITION",
    "CANDIDATE_TRANSITION_INTERVAL",
    "EARLIEST_OBSERVED_FAILURE",
    "LATEST_OBSERVED_PASS",
    "MULTIPLE_TRANSITIONS_OBSERVED",
    "NONMONOTONIC",
    "INCONCLUSIVE",
]


class TransitionPair(BaseModel):
    """Observed transition between two revisions."""

    model_config = ConfigDict(frozen=True)

    from_revision: str
    to_revision: str
    from_status: str
    to_status: str
    adjacent: bool


class TransitionLocalizationResult(ContractModel):
    """Result of localizing behavioural transitions along an ordered revision sequence."""

    test_id: str
    classification: TransitionClassification
    transitions: list[TransitionPair] = Field(default_factory=list)
    earliest_observed_failure: str | None = None
    latest_observed_pass: str | None = None
    is_nonmonotonic: bool = False
    epistemic_category: EpistemicCategory = EpistemicCategory.EXPERIMENTAL_FINDING
    notes: list[str] = Field(default_factory=list)


def _polarity(status: str) -> str | None:
    if status == "PASS":
        return "pass"
    if status == "MATCHING_REGRESSION_FAILURE":
        return "fail"
    return None


def localize_transitions(
    test_id: str, ordered_cells: list[MatrixCell]
) -> TransitionLocalizationResult:
    """Analyze observed pass/fail sequence without assuming monotonicity."""
    known: list[tuple[int, MatrixCell, str]] = []
    for idx, cell in enumerate(ordered_cells):
        pol = _polarity(cell.status)
        if pol is not None:
            known.append((idx, cell, pol))

    if not known:
        return TransitionLocalizationResult(
            test_id=test_id,
            classification="INCONCLUSIVE",
            notes=["No qualifying PASS or MATCHING_REGRESSION_FAILURE observations available."],
        )

    fail_revs = [c.revision for _, c, p in known if p == "fail"]
    pass_revs = [c.revision for _, c, p in known if p == "pass"]
    earliest_fail = fail_revs[0] if fail_revs else None
    latest_pass = pass_revs[-1] if pass_revs else None

    if not fail_revs:
        return TransitionLocalizationResult(
            test_id=test_id,
            classification="LATEST_OBSERVED_PASS",
            latest_observed_pass=latest_pass,
            notes=["All qualifying observations passed."],
        )
    if not pass_revs:
        return TransitionLocalizationResult(
            test_id=test_id,
            classification="EARLIEST_OBSERVED_FAILURE",
            earliest_observed_failure=earliest_fail,
            notes=["All qualifying observations exhibited the matching regression failure."],
        )

    transitions: list[TransitionPair] = []
    for (idx_a, cell_a, pol_a), (idx_b, cell_b, pol_b) in zip(known, known[1:], strict=False):
        if pol_a != pol_b:
            transitions.append(
                TransitionPair(
                    from_revision=cell_a.revision,
                    to_revision=cell_b.revision,
                    from_status=cell_a.status,
                    to_status=cell_b.status,
                    adjacent=(idx_b - idx_a == 1),
                )
            )

    pass_to_fail = [t for t in transitions if t.from_status == "PASS"]
    fail_to_pass = [t for t in transitions if t.to_status == "PASS"]
    nonmonotonic = len(pass_to_fail) > 1 or (
        bool(pass_to_fail)
        and bool(fail_to_pass)
        and known[0][2] == "pass"
        and known[-1][2] == "pass"
        and len(transitions) > 2
    )

    if len(transitions) > 1 and (len(pass_to_fail) > 1 or len(fail_to_pass) > 1):
        cls: TransitionClassification = "NONMONOTONIC"
        notes = [
            "Nonmonotonic pass/fail history detected; refusing to report a single first-bad commit."
        ]
    elif len(transitions) == 1:
        t = transitions[0]
        if t.adjacent:
            cls = "EXACT_ADJACENT_OBSERVED_TRANSITION"
            notes = ["Adjacent revisions bracket the observed behavioural transition."]
        else:
            cls = "CANDIDATE_TRANSITION_INTERVAL"
            notes = ["Gap contains untested or incompatible revisions."]
    else:
        cls = "MULTIPLE_TRANSITIONS_OBSERVED"
        notes = ["Both appearance and resolution transitions were observed in history."]

    return TransitionLocalizationResult(
        test_id=test_id,
        classification=cls,
        transitions=transitions,
        earliest_observed_failure=earliest_fail,
        latest_observed_pass=latest_pass,
        is_nonmonotonic=nonmonotonic or cls == "NONMONOTONIC",
        notes=notes,
    )


def bounded_bisect_next_index(
    low_index: int,
    high_index: int,
    *,
    monotonic_assumed: bool,
) -> int | None:
    """Return midpoint index for bounded bisect only when monotonicity is explicitly justified."""
    if not monotonic_assumed:
        raise ValueError("Binary search requires explicit monotonic_assumed=True justification.")
    if high_index - low_index <= 1:
        return None
    return (low_index + high_index) // 2
