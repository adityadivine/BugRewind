"""Integration and security tests for M16 loopback FastAPI local API."""

from __future__ import annotations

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
