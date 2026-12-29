"""Unit tests for M30 loopback-only `bugrewind serve` CLI security guard."""

from __future__ import annotations

from typer.testing import CliRunner

from bugrewind.cli.app import app

runner = CliRunner()


def test_serve_rejects_non_loopback_host() -> None:
    result = runner.invoke(app, ["serve", "--host", "0.0.0.0"])
    assert result.exit_code != 0
    assert "non-loopback" in (result.output + result.stderr).lower()
