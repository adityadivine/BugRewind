"""Unit and security tests for the safe snapshot and container experiment runner."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from bugrewind.api import _extract_issue_refs, create_app
from bugrewind.execution.runner import (
    _classify_combined_output,
    _compute_span_days,
    _select_runner_command,
    _validate_container_image,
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


def test_validate_container_image_blocks_flag_injection() -> None:
    assert _validate_container_image("python:3.12-slim") == "python:3.12-slim"
    assert _validate_container_image("my-org/test-img:v1") == "my-org/test-img:v1"
    for bad in ("", "--privileged", "img;rm -rf /", "has space"):
        with pytest.raises(ValueError):
            _validate_container_image(bad)


def test_extract_issue_refs_finds_github_numbers() -> None:
    assert _extract_issue_refs("fix: login bug (Fixes #42, closes #108) #42") == ["#42", "#108"]
    assert _extract_issue_refs("chore: update docs") == []


def test_api_ai_retrieve_enforces_cutoff_and_redacts_secrets() -> None:
    app = create_app(auth_token="secret-ephemeral-token")
    client = TestClient(app)
    headers = {"Authorization": "Bearer secret-ephemeral-token"}

    assert client.get("/ai/status").status_code == 401
    status_res = client.get("/ai/status", headers=headers)
    assert status_res.status_code == 200
    assert "available" in status_res.json()

    retrieve_res = client.post(
        "/ai/retrieve",
        headers=headers,
        json={
            "query": "token",
            "cutoff_date": "2026-06-01",
            "items": [
                {
                    "evidence_id": "ev-past",
                    "repository_id": "repo-1",
                    "source_timestamp": "2026-05-01",
                    "content": "token leak fixed; secret ghp_123456789012345678901234",
                },
                {
                    "evidence_id": "ev-future",
                    "repository_id": "repo-1",
                    "source_timestamp": "2026-07-01",
                    "content": "future token bug report",
                },
            ],
        },
    )
    assert retrieve_res.status_code == 200
    body = retrieve_res.json()
    assert body["engine"] == "sqlite-fts5"
    ids = [r["evidence_id"] for r in body["results"]]
    assert ids == ["ev-past"]
    assert "[REDACTED_SECRET]" in body["results"][0]["content"]


def test_api_ai_synthesize_runs_langgraph_and_respects_cutoff() -> None:
    app = create_app(auth_token="secret-ephemeral-token")
    client = TestClient(app)
    headers = {"Authorization": "Bearer secret-ephemeral-token"}

    assert (
        client.post(
            "/ai/synthesize",
            json={"query": "token", "repository_id": "repo-1", "items": []},
        ).status_code
        == 401
    )

    found = client.post(
        "/ai/synthesize",
        headers=headers,
        json={
            "query": "token",
            "repository_id": "repo-1",
            "cutoff_date": "2026-06-01",
            "items": [
                {
                    "evidence_id": "ev-1",
                    "repository_id": "repo-1",
                    "source_timestamp": "2026-05-01",
                    "content": "token validation bug fix",
                }
            ],
        },
    )
    assert found.status_code == 200
    fdata = found.json()
    assert fdata["status"] == "complete"
    assert fdata["cited_ids"] == ["ev-1"]
    assert fdata["invalid_citations"] == []

    paused = client.post(
        "/ai/synthesize",
        headers=headers,
        json={
            "query": "nonexistent",
            "repository_id": "repo-1",
            "cutoff_date": "2026-06-01",
            "items": [],
        },
    )
    assert paused.status_code == 200
    pdata = paused.json()
    assert pdata["status"] == "paused_for_approval"
    assert pdata["approval_required"] is True
