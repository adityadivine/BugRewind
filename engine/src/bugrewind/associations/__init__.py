"""Candidate fix commit association with explicit signal provenance."""

from __future__ import annotations

import re
from typing import Literal

from pydantic import Field

from bugrewind.contracts import ContractModel, EpistemicCategory, content_digest
from bugrewind.history import RevisionRecord
from bugrewind.mining import extract_issue_references

FixClassification = Literal[
    "DOCUMENTED_FIX",
    "STRONGLY_ASSOCIATED_FIX",
    "CANDIDATE_FIX",
    "UNRELATED_CHANGE",
    "UNKNOWN",
]

_FIX_WORD_RE = re.compile(r"\b(?:fix|bug|defect|regression|patch|resolve|hotfix)\b", re.IGNORECASE)
_NOISE_PREFIX_RE = re.compile(r"^(?:docs|style|chore|ci|typo)(?:\([^)]+\))?:", re.IGNORECASE)


class FixAssociationRecord(ContractModel):
    """Links a defect to a candidate fix commit (supports multi-fix / partial-fix histories)."""

    association_id: str
    repository_id: str
    defect_id: str
    commit_sha: str
    classification: FixClassification
    epistemic_category: EpistemicCategory
    signals: list[str] = Field(default_factory=list)
    touches_tests: bool = False
    is_partial_or_multi: bool = False


def classify_fix_commit(
    *,
    repository_id: str,
    defect_id: str,
    issue_number: str | None,
    rev: RevisionRecord,
    touches_tests: bool = False,
    touches_production_code: bool = True,
) -> FixAssociationRecord:
    """Classify how strongly a commit is associated with repairing a defect."""
    signals: list[str] = []
    refs = extract_issue_references(rev)
    has_closing = any(
        r.is_closing_directive and (issue_number is None or r.issue_number == issue_number)
        for r in refs
    )
    has_mention = any(
        not r.is_closing_directive and (issue_number is None or r.issue_number == issue_number)
        for r in refs
    )
    has_fix_word = bool(_FIX_WORD_RE.search(rev.subject))
    looks_noise = bool(_NOISE_PREFIX_RE.match(rev.subject.strip()))

    if has_closing:
        signals.append("explicit_closing_issue_directive")
    if has_mention:
        signals.append("issue_reference_mention")
    if has_fix_word:
        signals.append("fix_keyword_in_subject")
    if touches_tests:
        signals.append("modifies_or_adds_tests")
    if not touches_production_code:
        signals.append("no_production_code_changed")
    if looks_noise:
        signals.append("non_code_or_chore_prefix")

    classification: FixClassification
    epistemic: EpistemicCategory
    if has_closing and touches_production_code:
        classification = "DOCUMENTED_FIX"
        epistemic = EpistemicCategory.DOCUMENTED
    elif (has_mention and has_fix_word and touches_tests) and touches_production_code:
        classification = "STRONGLY_ASSOCIATED_FIX"
        epistemic = EpistemicCategory.HEURISTIC_ASSOCIATION
    elif looks_noise or not touches_production_code:
        classification = "UNRELATED_CHANGE"
        epistemic = EpistemicCategory.HEURISTIC_ASSOCIATION
    elif has_fix_word or has_mention:
        classification = "CANDIDATE_FIX"
        epistemic = EpistemicCategory.HEURISTIC_ASSOCIATION
    else:
        classification = "UNKNOWN"
        epistemic = EpistemicCategory.UNKNOWN

    assoc_id = (
        f"fix-{content_digest({'repo': repository_id, 'defect': defect_id, 'sha': rev.sha})[:12]}"
    )
    return FixAssociationRecord(
        association_id=assoc_id,
        repository_id=repository_id,
        defect_id=defect_id,
        commit_sha=rev.sha,
        classification=classification,
        epistemic_category=epistemic,
        signals=signals,
        touches_tests=touches_tests,
    )
