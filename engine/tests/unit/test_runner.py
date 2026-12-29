"""Unit and security tests for the safe snapshot and container experiment runner."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from bugrewind.api import create_app
from bugrewind.execution.runner import (
    _classify_combined_output,
    _compute_span_days,
    _select_runner_command,
    _validate_relative_repo_path,
)


def test_validate_relative_repo_path_blocks_traversal_and_absolute() -> None:
    assert _validate_relative_repo_path("tests/test_auth.py") == "tests/test_auth.py"
    assert _validate_relative_repo_path("backend\\test\\a.test.js") == "backend/test/a.test.js"

    for bad in ("", "/etc/passwd", "C:/Windows/win.ini", "../secret.py", "a/../../b.py"):
        with pytest.raises(ValueError):
            _validate_relative_repo_path(bad)


def test_select_runner_command_detects_python_and_node() -> None:
    py_img, py_cmd = _select_runner_command("tests/test_calc.py")
    assert py_img == "python:3.12-slim"
    assert py_cmd == ["python", "-m", "unittest", "tests/test_calc.py"]

    js_img, js_cmd = _select_runner_command("backend/test/auth.test.js")
    assert js_img == "node:20-alpine"
    assert js_cmd == ["node", "--test", "backend/test/auth.test.js"]

    with pytest.raises(ValueError):
        _select_runner_command("src/main.rs")


def test_classify_combined_output_handles_node_and_python_signatures() -> None:
    assert _classify_combined_output(0, "ok 1 - works") == "PASS"
    assert (
        _classify_combined_output(1, "ERR_ASSERTION: expected 429 got 200") == "ASSERTION_FAILURE"
    )
    assert _classify_combined_output(1, "AssertionError: 1 != 2") == "ASSERTION_FAILURE"
    assert _classify_combined_output(1, "Error [ERR_MODULE_NOT_FOUND]: foo") == "IMPORT_FAILURE"
    assert (
        _classify_combined_output(1, "ModuleNotFoundError: No module named 'x'") == "IMPORT_FAILURE"
    )
    assert _classify_combined_output(1, "some unknown exit message") == "UNKNOWN"
    assert _classify_combined_output(None, "", timed_out=True) == "TIMEOUT"


def test_api_experiments_run_enforces_auth_and_human_approval(tmp_path: object) -> None:
    app = create_app(auth_token="secret-ephemeral-token")
    client = TestClient(app)
    headers = {"Authorization": "Bearer secret-ephemeral-token"}

    payload = {
        "path": str(tmp_path),
        "repository_id": "repo-1",
        "defect_id": "bug-1",
        "test_file_path": "tests/test_a.py",
        "source_revision": "abcdef12",
        "target_revision": "12345678",
        "adaptation_mode": "EXACT",
        "human_approved": False,
    }

    assert client.post("/experiments/run", json=payload).status_code == 401
    res = client.post("/experiments/run", headers=headers, json=payload)
    assert res.status_code == 400
    assert "approval" in res.json()["detail"].lower()


def test_compute_span_days_handles_valid_and_missing_dates() -> None:
    assert _compute_span_days("2026-01-01T00:00:00Z", "2026-01-15T00:00:00Z") == 14
    assert _compute_span_days("2026-01-15T00:00:00Z", "2026-01-10T00:00:00Z") == 0
    assert _compute_span_days(None, "2026-01-15T00:00:00Z") is None
    assert _compute_span_days("2026-01-01T00:00:00Z", None) is None
    assert _compute_span_days("invalid", "2026-01-15T00:00:00Z") is None


def test_api_experiments_sweep_enforces_approval_and_bounds(tmp_path: object) -> None:
    app = create_app(auth_token="secret-ephemeral-token")
    client = TestClient(app)
    headers = {"Authorization": "Bearer secret-ephemeral-token"}

    base = {
        "path": str(tmp_path),
        "repository_id": "repo-1",
        "defect_id": "bug-1",
        "test_file_path": "tests/test_a.py",
        "source_revision": "abcdef12",
        "target_revisions": ["11111111", "22222222"],
        "adaptation_mode": "EXACT",
        "human_approved": False,
    }

    assert client.post("/experiments/sweep", json=base).status_code == 401
    assert client.post("/experiments/sweep", headers=headers, json=base).status_code == 400

    empty_res = client.post(
        "/experiments/sweep",
        headers=headers,
        json={**base, "human_approved": True, "target_revisions": []},
    )
    assert empty_res.status_code == 400

    too_many = [f"{i:08x}" for i in range(16)]
    bound_res = client.post(
        "/experiments/sweep",
        headers=headers,
        json={**base, "human_approved": True, "target_revisions": too_many},
    )
    assert bound_res.status_code == 400
