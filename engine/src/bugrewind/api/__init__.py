"""Authenticated, loopback-only FastAPI local engine service."""

from __future__ import annotations

import hashlib
import hmac
import json
import secrets
from pathlib import Path
from typing import Any, Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

from bugrewind import __tagline__, __version__
from bugrewind.execution import ApprovalError
from bugrewind.execution.runner import (
    run_transplanted_experiment,
    sweep_transplanted_experiment,
)
from bugrewind.git import GitCommandError, run_git, validate_git_ref
from bugrewind.history import TraversalMode, scan_history
from bugrewind.introduction import find_introduction_candidates
from bugrewind.isolation import (
    IsolationUnavailableError,
    ResourceLimits,
    build_hardened_container_command,
    detect_container_runtime,
)
from bugrewind.jobs import JobManager
from bugrewind.repositories import inspect_local_repository
from bugrewind.tests import extract_test_units, is_test_file_path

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


class AnalyzeCommitRequest(BaseModel):
    """Request body for real SZZ + test-discovery analysis of one commit."""

    path: str
    commit_sha: str


class CreateExperimentPlanRequest(BaseModel):
    """Request body for building an immutable, digest-verified experiment plan."""

    repository_id: str
    defect_id: str
    test_label: str
    target_revision: str
    adaptation_mode: Literal["EXACT", "MECHANICAL_ADAPTATION", "ASSISTED_ADAPTATION"] = "EXACT"
    human_approved: bool = False


class RunExperimentRequest(BaseModel):
    """Request body for executing a transplanted test in an isolated container."""

    path: str
    repository_id: str
    defect_id: str
    test_file_path: str
    source_revision: str
    target_revision: str
    adaptation_mode: Literal["EXACT", "MECHANICAL_ADAPTATION", "ASSISTED_ADAPTATION"] = "EXACT"
    human_approved: bool = False


class SweepExperimentRequest(BaseModel):
    """Request body for sweeping a transplanted test across multiple revisions."""

    path: str
    repository_id: str
    defect_id: str
    test_file_path: str
    source_revision: str
    target_revisions: list[str]
    adaptation_mode: Literal["EXACT", "MECHANICAL_ADAPTATION", "ASSISTED_ADAPTATION"] = "EXACT"
    human_approved: bool = False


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

    @app.post("/commits/analyze", dependencies=[Depends(require_auth)])
    def analyze_commit(body: AnalyzeCommitRequest) -> dict[str, Any]:
        repo_path = Path(body.path)
        if not repo_path.is_dir():
            raise HTTPException(status_code=400, detail="Repository path is not a directory.")
        try:
            safe_sha = validate_git_ref(body.commit_sha)
            repo_rec = inspect_local_repository(repo_path)
            meta_res = run_git(
                repo_path,
                ["show", "-s", "--format=%H%n%s%n%an%n%aI", safe_sha],
            )
            meta_lines = meta_res.stdout.splitlines()
            full_sha = meta_lines[0] if len(meta_lines) > 0 else safe_sha
            subject = meta_lines[1] if len(meta_lines) > 1 else ""
            author = meta_lines[2] if len(meta_lines) > 2 else ""
            date = meta_lines[3] if len(meta_lines) > 3 else ""

            files_res = run_git(
                repo_path,
                ["diff-tree", "--no-commit-id", "--name-only", "-r", full_sha],
            )
            changed_files = [f.strip() for f in files_res.stdout.splitlines() if f.strip()]
            test_files = [f for f in changed_files if is_test_file_path(f)]
            prod_files = [f for f in changed_files if not is_test_file_path(f)]

            raw_candidates = find_introduction_candidates(
                repo_path,
                repository_id=repo_rec.repository_id,
                defect_id=f"commit-{full_sha[:12]}",
                fix_commit_sha=full_sha,
            )
            candidates: list[dict[str, Any]] = []
            for cand in raw_candidates:
                c_meta = run_git(
                    repo_path,
                    ["show", "-s", "--format=%s%n%aI", cand.candidate_commit_sha],
                    check=False,
                )
                c_lines = c_meta.stdout.splitlines() if c_meta.returncode == 0 else []
                item = cand.model_dump()
                item["candidate_subject"] = c_lines[0] if len(c_lines) > 0 else ""
                item["candidate_date"] = c_lines[1] if len(c_lines) > 1 else ""
                candidates.append(item)

            discovered_tests: list[dict[str, Any]] = []
            for tpath in test_files[:15]:
                src_res = run_git(repo_path, ["show", f"{full_sha}:{tpath}"], check=False)
                if src_res.returncode != 0 or not src_res.stdout:
                    continue
                for unit in extract_test_units(tpath, src_res.stdout)[:20]:
                    discovered_tests.append(unit.model_dump())
        except (GitCommandError, FileNotFoundError, ValueError) as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

        return {
            "repository_id": repo_rec.repository_id,
            "repository_name": repo_rec.name,
            "commit_sha": full_sha,
            "subject": subject,
            "author": author,
            "date": date,
            "changed_files": changed_files,
            "production_files": prod_files,
            "test_files": test_files,
            "introduction_candidates": candidates,
            "discovered_tests": discovered_tests,
        }

    @app.post("/experiments/plan", dependencies=[Depends(require_auth)])
    def create_experiment_plan(body: CreateExperimentPlanRequest) -> dict[str, Any]:
        if not body.human_approved:
            raise HTTPException(
                status_code=400,
                detail="Explicit human approval is required before creating an experiment plan.",
            )
        safe_rev = validate_git_ref(body.target_revision)
        runtime = detect_container_runtime()
        canonical_spec = {
            "repository_id": body.repository_id,
            "defect_id": body.defect_id,
            "test_label": body.test_label,
            "target_revision": safe_rev,
            "adaptation_mode": body.adaptation_mode,
            "network_policy": "none",
            "root_filesystem": "read-only",
            "container_user": "65534:65534",
            "human_approved": True,
        }
        digest = hashlib.sha256(
            json.dumps(canonical_spec, sort_keys=True, separators=(",", ":")).encode("utf-8")
        ).hexdigest()
        effective_runtime = runtime or "docker"
        command_preview = build_hardened_container_command(
            effective_runtime,
            image="python:3.12-slim",
            workspace_dir=Path("/workspace-export"),
            command=["pytest", "-q"],
            limits=ResourceLimits(),
        )
        return {
            "status": "PLANNED_AWAITING_CONTAINER_RUN",
            "plan_digest": digest,
            "isolation_runtime": runtime,
            "isolation_ready": runtime is not None,
            "spec": canonical_spec,
            "command_preview": command_preview,
            "epistemic_note": (
                "Immutable plan created with human approval. No untrusted repository code "
                "was executed and no PASS/FAIL outcome has been fabricated."
            ),
        }

    @app.post("/experiments/run", dependencies=[Depends(require_auth)])
    def run_experiment(body: RunExperimentRequest) -> dict[str, Any]:
        try:
            return run_transplanted_experiment(
                Path(body.path),
                repository_id=body.repository_id,
                defect_id=body.defect_id,
                test_file_path=body.test_file_path,
                source_revision=body.source_revision,
                target_revision=body.target_revision,
                adaptation_mode=body.adaptation_mode,
                human_approved=body.human_approved,
            )
        except ApprovalError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        except IsolationUnavailableError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc
        except (GitCommandError, FileNotFoundError, ValueError) as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @app.post("/experiments/sweep", dependencies=[Depends(require_auth)])
    def sweep_experiment(body: SweepExperimentRequest) -> dict[str, Any]:
        try:
            return sweep_transplanted_experiment(
                Path(body.path),
                repository_id=body.repository_id,
                defect_id=body.defect_id,
                test_file_path=body.test_file_path,
                source_revision=body.source_revision,
                target_revisions=body.target_revisions,
                adaptation_mode=body.adaptation_mode,
                human_approved=body.human_approved,
            )
        except ApprovalError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        except IsolationUnavailableError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc
        except (GitCommandError, FileNotFoundError, ValueError) as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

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
