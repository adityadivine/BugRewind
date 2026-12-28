"""Unit tests for M01 foundation: CLI and contracts."""

from __future__ import annotations

import json

from typer.testing import CliRunner

from bugrewind import __version__
from bugrewind.cli.app import app
from bugrewind.contracts import EpistemicCategory, canonical_json, content_digest

runner = CliRunner()


def test_version_command_json() -> None:
    result = runner.invoke(app, ["version", "--json"])
    assert result.exit_code == 0
    payload = json.loads(result.stdout)
    assert payload["name"] == "bugrewind"
    assert payload["version"] == __version__


def test_doctor_command_json() -> None:
    result = runner.invoke(app, ["doctor", "--json"])
    assert result.exit_code == 0
    payload = json.loads(result.stdout)
    assert payload["bugrewind_version"] == __version__
    assert payload["ai_required"] is False
    assert isinstance(payload["isolation_ready"], bool)
    assert "git" in payload


def test_canonical_json_and_digest_deterministic() -> None:
    a = {"b": 2, "a": 1}
    b = {"a": 1, "b": 2}
    assert canonical_json(a) == canonical_json(b)
    assert content_digest(a) == content_digest(b)
    assert len(content_digest(a)) == 64


def test_epistemic_categories_present() -> None:
    assert EpistemicCategory.OBSERVED == "OBSERVED"
    assert EpistemicCategory.EXPERIMENTAL_FINDING == "EXPERIMENTAL_FINDING"
    assert EpistemicCategory.HEURISTIC_ASSOCIATION == "HEURISTIC_ASSOCIATION"
    assert EpistemicCategory.UNKNOWN == "UNKNOWN"
