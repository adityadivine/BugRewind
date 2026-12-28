"""Reproducible synthetic evaluation harness for BugRewind core algorithms.

All outputs are strictly labeled SYNTHETIC_FIXTURE_ONLY and must never be
presented as real-world repository evaluation results.
"""

from __future__ import annotations

import json
import time

from bugrewind.associations import classify_fix_commit
from bugrewind.detectability import build_detectability_matrix, classify_cell_status
from bugrewind.detectability import DetectabilityObservation
from bugrewind.history import RevisionRecord
from bugrewind.localization import localize_transitions


def _make_rev(sha: str, subject: str, body: str = "") -> RevisionRecord:
    return RevisionRecord(
        sha=sha,
        parents=["0" * 40],
        is_merge=False,
        author_name="Synth",
        author_email="synth@bugrewind.local",
        author_timestamp="2026-01-10T00:00:00Z",
        committer_timestamp="2026-01-10T00:00:00Z",
        subject=subject,
        body=body,
    )


def run_synthetic_benchmark() -> dict[str, object]:
    t0 = time.perf_counter()

    # 1. Fix association precision/recall on labeled synthetic commits
    labeled_commits = [
        (_make_rev("1" * 40, "fix(auth): check expiry", "Fixes #42"), True, True),
        (_make_rev("2" * 40, "fix: prevent divide by zero", "Closes #99"), True, True),
        (_make_rev("3" * 40, "docs: fix typo in README"), False, False),
        (_make_rev("4" * 40, "chore: fix lint formatting"), False, False),
    ]
    tp = fp = fn = tn = 0
    for rev, touches_prod, expected_fix in labeled_commits:
        pred = classify_fix_commit(
            repository_id="synth",
            defect_id="d",
            issue_number=None,
            rev=rev,
            touches_production_code=touches_prod,
        )
        is_pred = pred.classification in {"DOCUMENTED_FIX", "STRONGLY_ASSOCIATED_FIX"}
        if is_pred and expected_fix:
            tp += 1
        elif is_pred and not expected_fix:
            fp += 1
        elif not is_pred and expected_fix:
            fn += 1
        else:
            tn += 1

    # 2. Detectability signature precision & non-interpolation
    sig = "AssertionError: expired token"
    obs_inputs = [
        ("v1.0", "PASS", None),
        ("v1.1", "ASSERTION_FAILURE", "AssertionError: unrelated"),
        ("v1.2", "ASSERTION_FAILURE", sig),
        ("v1.4", "PASS", None),
    ]
    obs = []
    for rev, outcome, observed_sig in obs_inputs:
        status, matched = classify_cell_status(
            outcome,  # type: ignore[arg-type]
            expected_signature=sig,
            observed_signature=observed_sig,
        )
        obs.append(
            DetectabilityObservation(
                observation_id=f"obs-{rev}",
                repository_id="synth",
                test_id="t1",
                source_revision="fix",
                target_revision=rev,
                outcome=outcome,  # type: ignore[arg-type]
                cell_status=status,
                failure_signature=observed_sig,
                signature_matched=matched,
                experiment_result_id=f"res-{rev}",
            )
        )
    matrix = build_detectability_matrix(["t1"], ["v1.0", "v1.1", "v1.2", "v1.3", "v1.4"], obs)
    loc = localize_transitions("t1", matrix.cells["t1"])

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 3)
    return {
        "dataset_scope": "SYNTHETIC_FIXTURE_ONLY",
        "real_repository_results": None,
        "elapsed_ms": elapsed_ms,
        "fix_association": {
            "tp": tp,
            "fp": fp,
            "fn": fn,
            "tn": tn,
            "precision": round(tp / (tp + fp), 4) if (tp + fp) else None,
            "recall": round(tp / (tp + fn), 4) if (tp + fn) else None,
        },
        "detectability": {
            "untested_cells_preserved": matrix.untested_cell_count,
            "earliest_observed_detection": matrix.earliest_observed_detection["t1"],
            "non_matching_classified_other": matrix.cells["t1"][1].status
            == "OTHER_ASSERTION_FAILURE",
        },
        "localization": {
            "classification": loc.classification,
            "is_nonmonotonic": loc.is_nonmonotonic,
        },
    }


if __name__ == "__main__":
    print(json.dumps(run_synthetic_benchmark(), indent=2))
