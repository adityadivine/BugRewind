"""Durable job state machine and bounded SSE event history."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

JobStatus = Literal["QUEUED", "RUNNING", "COMPLETED", "FAILED", "CANCELLED"]


class JobEvent(BaseModel):
    """Sequence-numbered event emitted for incremental SSE streaming."""

    model_config = ConfigDict(frozen=True)

    seq: int
    job_id: str
    kind: str
    message: str
    timestamp: str = Field(default_factory=lambda: datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"))
    payload: dict[str, Any] = Field(default_factory=dict)


class JobRecord(BaseModel):
    """Tracked asynchronous job state."""

    model_config = ConfigDict(frozen=True)

    job_id: str
    kind: str
    status: JobStatus
    created_at: str
    updated_at: str
    cancel_requested: bool = False


class JobManager:
    """In-memory bounded job & SSE event manager (loopback local API)."""

    def __init__(self, *, max_events_per_job: int = 200) -> None:
        self._jobs: dict[str, JobRecord] = {}
        self._events: dict[str, list[JobEvent]] = {}
        self._seq: dict[str, int] = {}
        self._max_events = max_events_per_job

    def create_job(self, job_id: str, kind: str) -> JobRecord:
        now = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        rec = JobRecord(job_id=job_id, kind=kind, status="QUEUED", created_at=now, updated_at=now)
        self._jobs[job_id] = rec
        self._events[job_id] = []
        self._seq[job_id] = 0
        self.emit(job_id, "state", f"Job {job_id} queued.")
        return rec

    def get(self, job_id: str) -> JobRecord | None:
        return self._jobs.get(job_id)

    def list_jobs(self) -> list[JobRecord]:
        return list(self._jobs.values())

    def cancel(self, job_id: str) -> JobRecord | None:
        rec = self._jobs.get(job_id)
        if rec is None:
            return None
        now = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        updated = rec.model_copy(
            update={"status": "CANCELLED", "cancel_requested": True, "updated_at": now}
        )
        self._jobs[job_id] = updated
        self.emit(job_id, "cancelled", f"Job {job_id} cancelled.")
        return updated

    def emit(
        self,
        job_id: str,
        kind: str,
        message: str,
        payload: dict[str, Any] | None = None,
    ) -> JobEvent:
        seq = self._seq.get(job_id, 0) + 1
        self._seq[job_id] = seq
        event = JobEvent(
            seq=seq,
            job_id=job_id,
            kind=kind,
            message=message,
            payload=dict(payload or {}),
        )
        bucket = self._events.setdefault(job_id, [])
        bucket.append(event)
        if len(bucket) > self._max_events:
            del bucket[: len(bucket) - self._max_events]
        return event

    def events_since(self, job_id: str, last_seq: int = 0) -> list[JobEvent]:
        return [ev for ev in self._events.get(job_id, []) if ev.seq > last_seq]
