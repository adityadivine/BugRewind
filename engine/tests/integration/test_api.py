"""Integration and security tests for M16 loopback FastAPI local API."""

from __future__ import annotations

import subprocess
from pathlib import Path

from fastapi.testclient import TestClient

from bugrewind.api import create_app
from bugrewind.jobs import JobManager


def test_api_enforces_auth_host_origin_and_streams_sse() -> None:
    jobs = JobManager()
    jobs.create_job("job-1", "history_scan")
    app = create_app(auth_token="secret-ephemeral-token", job_manager=jobs)
    client = TestClient(app)

    assert client.get("/health").status_code == 200
    assert client.get("/capabilities").status_code == 401

    headers = {"Authorization": "Bearer secret-ephemeral-token"}
    caps = client.get("/capabilities", headers=headers)
    assert caps.status_code == 200
    assert caps.json()["shell_endpoints_enabled"] is False
    assert caps.json()["loopback_only"] is True

    bad_host = client.get("/health", headers={"Host": "evil.example.com"})
    assert bad_host.status_code == 403

    bad_origin = client.get(
        "/capabilities",
        headers={**headers, "Origin": "https://evil.example.com"},
    )
    assert bad_origin.status_code == 403

    sse = client.get("/jobs/job-1/events", headers=headers)
    assert sse.status_code == 200
    assert "id: 1" in sse.text
    assert "Job job-1 queued." in sse.text

    cancelled = client.post("/jobs/job-1/cancel", headers=headers)
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "CANCELLED"


def test_api_allows_cors_preflight_only_for_allowed_origins() -> None:
    app = create_app(auth_token="secret-ephemeral-token")
    client = TestClient(app)

    preflight = client.options(
        "/capabilities",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "Authorization",
        },
    )
    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == "http://localhost:5173"

    allowed_get = client.get(
        "/capabilities",
        headers={
            "Authorization": "Bearer secret-ephemeral-token",
            "Origin": "http://localhost:5173",
        },
    )
    assert allowed_get.status_code == 200
    assert allowed_get.headers.get("access-control-allow-origin") == "http://localhost:5173"

    blocked_get = client.get(
        "/capabilities",
        headers={
            "Authorization": "Bearer secret-ephemeral-token",
            "Origin": "https://evil.example.com",
        },
    )
    assert blocked_get.status_code == 403
    assert "access-control-allow-origin" not in blocked_get.headers


def test_api_inspects_and_scans_local_git_repository(tmp_path: Path) -> None:
    repo = tmp_path / "sample-repo"
    repo.mkdir()
    subprocess.run(["git", "init", str(repo)], check=True, capture_output=True)
    subprocess.run(
        ["git", "-C", str(repo), "config", "user.email", "test@example.com"],
        check=True,
        capture_output=True,
    )
    subprocess.run(
        ["git", "-C", str(repo), "config", "user.name", "Tester"],
        check=True,
        capture_output=True,
    )
    (repo / "README.md").write_text("hello\n", encoding="utf-8")
    subprocess.run(["git", "-C", str(repo), "add", "README.md"], check=True, capture_output=True)
    subprocess.run(
        ["git", "-C", str(repo), "commit", "-m", "init: sample commit"],
        check=True,
        capture_output=True,
    )

    app = create_app(auth_token="secret-ephemeral-token")
    client = TestClient(app)
    headers = {"Authorization": "Bearer secret-ephemeral-token"}

    assert client.post("/history/scan", json={"path": str(repo)}).status_code == 401

    inspect_res = client.post("/repositories/inspect", headers=headers, json={"path": str(repo)})
    assert inspect_res.status_code == 200
    assert inspect_res.json()["name"] == "sample-repo"
    assert inspect_res.json()["resolved_path"] == str(repo.resolve())

    scan_res = client.post(
        "/history/scan",
        headers=headers,
        json={"path": str(repo), "max_commits": 10},
    )
    assert scan_res.status_code == 200
    data = scan_res.json()
    assert len(data["revisions"]) == 1
    assert data["revisions"][0]["subject"] == "init: sample commit"

    non_git = tmp_path / "plain-dir"
    non_git.mkdir()
    bad_repo = client.post("/repositories/inspect", headers=headers, json={"path": str(non_git)})
    assert bad_repo.status_code == 400

    missing_dir = client.post(
        "/history/scan",
        headers=headers,
        json={"path": str(tmp_path / "does-not-exist")},
    )
    assert missing_dir.status_code == 400


def test_api_analyzes_fix_commit_with_szz_and_test_discovery(tmp_path: Path) -> None:
    repo = tmp_path / "buggy-repo"
    repo.mkdir()
    subprocess.run(["git", "init", str(repo)], check=True, capture_output=True)
    subprocess.run(
        ["git", "-C", str(repo), "config", "user.email", "test@example.com"],
        check=True,
        capture_output=True,
    )
    subprocess.run(
        ["git", "-C", str(repo), "config", "user.name", "Tester"],
        check=True,
        capture_output=True,
    )

    # Commit 1: introduces buggy line
    (repo / "auth.py").write_text("def is_valid(age):\n    return age >= 0\n", encoding="utf-8")
    subprocess.run(["git", "-C", str(repo), "add", "auth.py"], check=True, capture_output=True)
    subprocess.run(
        ["git", "-C", str(repo), "commit", "-m", "feat: add token validator"],
        check=True,
        capture_output=True,
    )
    intro_sha = subprocess.run(
        ["git", "-C", str(repo), "rev-parse", "HEAD"],
        check=True,
        capture_output=True,
        text=True,
    ).stdout.strip()

    # Commit 2: fixes buggy line and adds regression test
    (repo / "auth.py").write_text("def is_valid(age):\n    return age > 0\n", encoding="utf-8")
    (repo / "test_auth.py").write_text(
        "from auth import is_valid\n\ndef test_rejects_zero():\n    assert not is_valid(0)\n",
        encoding="utf-8",
    )
    subprocess.run(
        ["git", "-C", str(repo), "add", "auth.py", "test_auth.py"],
        check=True,
        capture_output=True,
    )
    subprocess.run(
        ["git", "-C", str(repo), "commit", "-m", "fix: reject zero age token"],
        check=True,
        capture_output=True,
    )
    fix_sha = subprocess.run(
        ["git", "-C", str(repo), "rev-parse", "HEAD"],
        check=True,
        capture_output=True,
        text=True,
    ).stdout.strip()

    app = create_app(auth_token="secret-ephemeral-token")
    client = TestClient(app)
    headers = {"Authorization": "Bearer secret-ephemeral-token"}

    assert (
        client.post("/commits/analyze", json={"path": str(repo), "commit_sha": fix_sha}).status_code
        == 401
    )

    res = client.post(
        "/commits/analyze",
        headers=headers,
        json={"path": str(repo), "commit_sha": fix_sha},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["commit_sha"] == fix_sha
    assert "auth.py" in data["production_files"]
    assert "test_auth.py" in data["test_files"]
    assert len(data["introduction_candidates"]) == 1
    assert data["introduction_candidates"][0]["candidate_commit_sha"] == intro_sha
    assert data["introduction_candidates"][0]["candidate_subject"] == "feat: add token validator"
    assert len(data["discovered_tests"]) == 1
    assert data["discovered_tests"][0]["symbol_name"] == "test_rejects_zero"


def test_api_experiment_plan_requires_approval_and_returns_digest() -> None:
    app = create_app(auth_token="secret-ephemeral-token")
    client = TestClient(app)
    headers = {"Authorization": "Bearer secret-ephemeral-token"}

    payload = {
        "repository_id": "repo-1",
        "defect_id": "bug-42",
        "test_label": "tests/test_auth.py::test_rejects_zero",
        "target_revision": "abcdef12",
        "adaptation_mode": "EXACT",
        "human_approved": False,
    }

    assert client.post("/experiments/plan", json=payload).status_code == 401
    assert client.post("/experiments/plan", headers=headers, json=payload).status_code == 400

    approved_res = client.post(
        "/experiments/plan",
        headers=headers,
        json={**payload, "human_approved": True},
    )
    assert approved_res.status_code == 200
    data = approved_res.json()
    assert data["status"] == "PLANNED_AWAITING_CONTAINER_RUN"
    assert len(data["plan_digest"]) == 64
    assert "--network=none" in data["command_preview"]
    assert "--read-only" in data["command_preview"]
    assert "65534:65534" in data["command_preview"]


def test_api_ai_status_hybrid_retrieve_and_sweep_stream_auth() -> None:
    app = create_app(auth_token="secret-ephemeral-token")
    client = TestClient(app)
    headers = {"Authorization": "Bearer secret-ephemeral-token"}

    status_res = client.get("/ai/status", headers=headers)
    assert status_res.status_code == 200
    status_data = status_res.json()
    assert status_data["hybrid_available"] is True
    assert "embeddings_available" in status_data
    assert status_data["embeddings_model"] == "all-MiniLM-L6-v2"

    retrieve_res = client.post(
        "/ai/retrieve",
        headers=headers,
        json={
            "query": "cache invalidation",
            "cutoff_date": "2026-06-01",
            "repository_id": "repo-1",
            "use_hybrid": True,
            "items": [
                {
                    "evidence_id": "ev-old",
                    "repository_id": "repo-1",
                    "source_timestamp": "2026-03-01",
                    "content": "fix: cache invalidation bug in session store",
                },
                {
                    "evidence_id": "ev-future",
                    "repository_id": "repo-1",
                    "source_timestamp": "2026-12-01",
                    "content": "fix: future cache invalidation regression",
                },
            ],
        },
    )
    assert retrieve_res.status_code == 200
    rdata = retrieve_res.json()
    assert rdata["engine"].startswith("hybrid-rrf-")
    ids = [r["evidence_id"] for r in rdata["results"]]
    assert "ev-old" in ids
    assert "ev-future" not in ids

    assert (
        client.post(
            "/experiments/sweep/stream",
            json={
                "path": ".",
                "repository_id": "repo-1",
                "defect_id": "d1",
                "test_file_path": "tests/test_a.py",
                "source_revision": "HEAD",
                "target_revisions": ["HEAD"],
                "human_approved": False,
            },
        ).status_code
        == 401
    )
    unapproved = client.post(
        "/experiments/sweep/stream",
        headers=headers,
        json={
            "path": ".",
            "repository_id": "repo-1",
            "defect_id": "d1",
            "test_file_path": "tests/test_a.py",
            "source_revision": "HEAD",
            "target_revisions": ["HEAD"],
            "human_approved": False,
        },
    )
    assert unapproved.status_code == 200
    assert '"type": "error"' in unapproved.text
