"""SQLite persistence with migrations and content-addressed artifact storage."""

from __future__ import annotations

import json
import sqlite3
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from bugrewind.contracts import canonical_json, content_digest

MAX_IMPORT_BYTES = 10 * 1024 * 1024  # 10 MiB

_MIGRATIONS: list[tuple[int, str]] = [
    (
        1,
        """
        CREATE TABLE IF NOT EXISTS repositories (
            repository_id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            payload_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS investigations (
            investigation_id TEXT PRIMARY KEY,
            repository_id TEXT NOT NULL,
            title TEXT NOT NULL,
            payload_json TEXT NOT NULL,
            digest TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (repository_id) REFERENCES repositories(repository_id)
        );
        CREATE TABLE IF NOT EXISTS artifacts (
            digest TEXT PRIMARY KEY,
            byte_size INTEGER NOT NULL,
            media_type TEXT NOT NULL,
            storage_path TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS jobs (
            job_id TEXT PRIMARY KEY,
            kind TEXT NOT NULL,
            status TEXT NOT NULL,
            payload_json TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        """,
    )
]


class BugRewindStore:
    """Durable SQLite store with versioned migrations and content-addressed blob store."""

    def __init__(self, db_path: Path, *, max_artifact_bytes: int = 50 * 1024 * 1024) -> None:
        self.db_path = db_path
        self.blob_dir = db_path.parent / "artifacts"
        self.max_artifact_bytes = max_artifact_bytes
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.blob_dir.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(str(self.db_path))
        self._conn.execute("PRAGMA foreign_keys = ON")
        self._conn.execute("PRAGMA journal_mode = WAL")
        self._apply_migrations()

    def close(self) -> None:
        self._conn.close()

    def _apply_migrations(self) -> None:
        self._conn.execute(
            """
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version INTEGER PRIMARY KEY,
                applied_at TEXT NOT NULL
            )
            """
        )
        applied = {
            row[0] for row in self._conn.execute("SELECT version FROM schema_migrations").fetchall()
        }
        now = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        for version, sql in _MIGRATIONS:
            if version in applied:
                continue
            with self._conn:
                self._conn.executescript(sql)
                self._conn.execute(
                    "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
                    (version, now),
                )

    def schema_version(self) -> int:
        row = self._conn.execute("SELECT MAX(version) FROM schema_migrations").fetchone()
        return int(row[0] or 0)

    def upsert_repository(self, repository_id: str, name: str, payload: dict[str, Any]) -> None:
        now = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        with self._conn:
            self._conn.execute(
                """
                INSERT INTO repositories (repository_id, name, payload_json, updated_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(repository_id) DO UPDATE SET
                    name = excluded.name,
                    payload_json = excluded.payload_json,
                    updated_at = excluded.updated_at
                """,
                (repository_id, name, canonical_json(payload), now),
            )

    def list_repositories(self) -> list[dict[str, Any]]:
        rows = self._conn.execute(
            "SELECT payload_json FROM repositories ORDER BY updated_at DESC"
        ).fetchall()
        return [json.loads(row[0]) for row in rows]

    def save_investigation(
        self,
        investigation_id: str,
        repository_id: str,
        title: str,
        payload: dict[str, Any],
    ) -> str:
        now = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        encoded = canonical_json(payload)
        digest = content_digest(encoded.encode("utf-8"))
        with self._conn:
            self._conn.execute(
                """
                INSERT INTO investigations
                    (investigation_id, repository_id, title, payload_json, digest, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(investigation_id) DO UPDATE SET
                    title = excluded.title,
                    payload_json = excluded.payload_json,
                    digest = excluded.digest,
                    updated_at = excluded.updated_at
                """,
                (investigation_id, repository_id, title, encoded, digest, now),
            )
        return digest

    def load_investigation(self, investigation_id: str) -> dict[str, Any] | None:
        row = self._conn.execute(
            "SELECT payload_json FROM investigations WHERE investigation_id = ?",
            (investigation_id,),
        ).fetchone()
        return json.loads(row[0]) if row else None

    def put_artifact(self, content: bytes, *, media_type: str = "application/octet-stream") -> str:
        if len(content) > self.max_artifact_bytes:
            raise ValueError(f"Artifact exceeds quota ({len(content)} > {self.max_artifact_bytes})")
        digest = content_digest(content)
        target = self.blob_dir / digest[:2] / digest
        if not target.exists():
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)
        now = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        with self._conn:
            self._conn.execute(
                """
                INSERT OR IGNORE INTO artifacts
                    (digest, byte_size, media_type, storage_path, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    digest,
                    len(content),
                    media_type,
                    str(target.relative_to(self.db_path.parent)),
                    now,
                ),
            )
        return digest

    def get_artifact(self, digest: str) -> bytes | None:
        row = self._conn.execute(
            "SELECT storage_path FROM artifacts WHERE digest = ?",
            (digest,),
        ).fetchone()
        if not row:
            return None
        path = self.db_path.parent / row[0]
        return path.read_bytes() if path.exists() else None


def validate_import_bundle(raw_bytes: bytes) -> dict[str, Any]:
    """Safely parse and validate an imported investigation bundle against size & version limits."""
    if len(raw_bytes) > MAX_IMPORT_BYTES:
        raise ValueError(f"Import bundle exceeds max size ({len(raw_bytes)} > {MAX_IMPORT_BYTES})")
    try:
        data = json.loads(raw_bytes.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ValueError(f"Corrupted investigation bundle: {exc}") from exc
    if not isinstance(data, dict):
        raise ValueError("Investigation bundle must be a JSON object.")
    if data.get("schema_version") != "1.0.0":
        raise ValueError(f"Unsupported schema_version: {data.get('schema_version')!r}")
    for key in ("investigation_id", "repository_id", "title"):
        if not isinstance(data.get(key), str) or not data[key].strip():
            raise ValueError(f"Investigation bundle missing required field: {key!r}")
    return data
