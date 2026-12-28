"""Unit tests for M08 transplantation, outcome classification, and baseline validation."""

from __future__ import annotations

import pytest

from bugrewind.reconstruction import ReconstructionArtifact
from bugrewind.transplantation import (
    ExperimentResultRecord,
    classify_execution_outcome,
    plan_transplantation,
    validate_baseline_and_repair,
)


def _artifact() -> ReconstructionArtifact:
    return ReconstructionArtifact(
        reconstruction_id="rec-1",
        repository_id="repo-1",
        test_id="t-1",
        source_revision="a" * 40,
        file_path="test_auth.py",
        source_content="from auth import validate_token\nassert validate_token('x') is False\n",
        source_digest="0" * 64,
        imported_modules=["auth"],
        imported_symbols=["auth:validate_token"],
    )


def test_exact_mechanical_and_assisted_modes() -> None:
    art = _artifact()

    exact = plan_transplantation(art, target_revision="b" * 40, mode="EXACT")
    assert exact.adaptation is None
    assert exact.target_source == art.source_content

    mech = plan_transplantation(
        art,
        target_revision="b" * 40,
        mode="MECHANICAL_ADAPTATION",
        rename_map={"validate_token": "check_token"},
    )
    assert mech.adaptation is not None
    assert "check_token" in mech.target_source
    assert "validate_token->check_token" in mech.adaptation.applied_mappings
    assert "is False" in mech.target_source  # Assertions preserved

    with pytest.raises(PermissionError):
        plan_transplantation(
            art,
            target_revision="b" * 40,
            mode="ASSISTED_ADAPTATION",
            assisted_source="assert True\n",
            assisted_approved=False,
        )


def test_outcome_classifier_does_not_conflate_import_errors_with_defects() -> None:
    assert classify_execution_outcome(0, "1 passed") == "PASS"
    assert (
        classify_execution_outcome(1, "ModuleNotFoundError: No module named 'foo'")
        == "IMPORT_FAILURE"
    )
    assert (
        classify_execution_outcome(1, "AttributeError: module has no attribute 'bar'")
        == "MISSING_API"
    )
    assert classify_execution_outcome(1, "AssertionError: True != False") == "ASSERTION_FAILURE"
    assert classify_execution_outcome(1, "", timed_out=True) == "TIMEOUT"
    assert classify_execution_outcome(None, "") == "NOT_EXECUTED"


def test_baseline_and_repair_validation() -> None:
    aff = ExperimentResultRecord(
        result_id="res-1",
        experiment_plan_id="exp-1",
        test_id="t-1",
        target_revision="b" * 40,
        exit_code=1,
        outcome="ASSERTION_FAILURE",
        raw_output_digest="1" * 64,
    )
    fix = ExperimentResultRecord(
        result_id="res-2",
        experiment_plan_id="exp-2",
        test_id="t-1",
        target_revision="c" * 40,
        exit_code=0,
        outcome="PASS",
        raw_output_digest="2" * 64,
    )
    assert validate_baseline_and_repair("t-1", aff, fix).validated is True

    bad_fix = fix.model_copy(update={"outcome": "IMPORT_FAILURE", "exit_code": 1})
    assert validate_baseline_and_repair("t-1", aff, bad_fix).validated is False
