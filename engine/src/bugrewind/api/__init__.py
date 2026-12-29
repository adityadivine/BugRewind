"""Authenticated, loopback-only FastAPI local engine service."""

from __future__ import annotations

import hmac
import secrets
from pathlib import Path
from typing import Any

from fastapi import Depends, FastAPI, Header, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

from bugrewind import __tagline__, __version__
from bugrewind.git import GitCommandError
from bugrewind.history import TraversalMode, scan_history
from bugrewind.isolation import detect_container_runtime
from bugrewind.jobs import JobManager
from bugrewind.repositories import inspect_local_repository

ALLOWED_HOSTS = {"127.0.0.1", "localhost", "testserver"}
DEFAULT_ORIGINS = {
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    "http://127.0.0.1:4173",
    "http://localhost:4173",
}


class InspectRepoRequest(BaseModel):
    """Request body for inspecting a local repository."""

    path: str


class ScanHistoryRequest(BaseModel):
    """Request body for a bounded read-only Git history scan."""

    path: str
    ref: str = "HEAD"
    max_commits: int = Field(default=50, ge=1, le=500)
    mode: TraversalMode = "full"


def generate_ephemeral_token() -> str:
    """Generate a cryptographically random ephemeral bearer token."""
    return secrets.token_urlsafe(32)


def create_app(
    *,
    auth_token: str | None = None,
    allowed_origins: set[str] | None = None,
    job_manager: JobManager | None = None,
) -> FastAPI:
    """Create the loopback-authenticated BugRewind FastAPI app."""
    token = auth_token or generate_ephemeral_token()
    origins = allowed_origins if allowed_origins is not None else set(DEFAULT_ORIGINS)
    jobs = job_manager or JobManager()

    app = FastAPI(title="BugRewind Local Engine", version=__version__)
    app.state.auth_token = token
    app.state.jobs = jobs

    @app.middleware("http")
    async def host_and_origin_guard(request: Request, call_next: Any) -> Any:
        host_header = request.headers.get("host", "").split(":", 1)[0].lower()
        if host_header and host_header not in ALLOWED_HOSTS:
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={"detail": "Host header rejected (loopback only)."},
            )
        origin = request.headers.get("origin")
        if origin and origin not in origins:
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={"detail": "Origin rejected."},
            )
        return await call_next(request)

    def require_auth(authorization: str | None = Header(default=None)) -> None:
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing token.")
        presented = authorization.removeprefix("Bearer ").strip()
        if not hmac.compare_digest(presented, token):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token.")

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "version": __version__, "tagline": __tagline__}

    @app.get("/capabilities", dependencies=[Depends(require_auth)])
    def capabilities() -> dict[str, Any]:
        rt = detect_container_runtime()
        return {
            "version": __version__,
            "isolation_runtime": rt,
            "isolation_ready": rt is not None,
            "ai_required": False,
            "shell_endpoints_enabled": False,
            "loopback_only": True,
        }

    @app.post("/repositories/inspect", dependencies=[Depends(require_auth)])
    def inspect_repo(body: InspectRepoRequest) -> dict[str, Any]:
        repo_path = Path(body.path)
        if not repo_path.is_dir():
            raise HTTPException(status_code=400, detail="Repository path is not a directory.")
        try:
            record = inspect_local_repository(repo_path)
        except (GitCommandError, FileNotFoundError, ValueError) as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        return record.model_dump()

    @app.post("/history/scan", dependencies=[Depends(require_auth)])
    def scan_repo_history(body: ScanHistoryRequest) -> dict[str, Any]:
        repo_path = Path(body.path)
        if not repo_path.is_dir():
            raise HTTPException(status_code=400, detail="Repository path is not a directory.")
        try:
            result = scan_history(
                repo_path,
                ref=body.ref,
                max_commits=body.max_commits,
                mode=body.mode,
            )
        except (GitCommandError, FileNotFoundError, ValueError) as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        return result.model_dump()

    @app.get("/jobs", dependencies=[Depends(require_auth)])
    def list_jobs() -> list[dict[str, Any]]:
        return [j.model_dump() for j in jobs.list_jobs()]

    @app.post("/jobs/{job_id}/cancel", dependencies=[Depends(require_auth)])
    def cancel_job(job_id: str) -> dict[str, Any]:
        rec = jobs.cancel(job_id)
        if rec is None:
            raise HTTPException(status_code=404, detail="Job not found.")
        return rec.model_dump()

    @app.get("/jobs/{job_id}/events", dependencies=[Depends(require_auth)])
    def stream_job_events(job_id: str, last_seq: int = 0) -> StreamingResponse:
        if jobs.get(job_id) is None:
            raise HTTPException(status_code=404, detail="Job not found.")

        def event_stream() -> Any:
            for ev in jobs.events_since(job_id, last_seq=last_seq):
                yield f"id: {ev.seq}\nevent: {ev.kind}\ndata: {ev.model_dump_json()}\n\n"

        return StreamingResponse(event_stream(), media_type="text/event-stream")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=sorted(origins),
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    return app
