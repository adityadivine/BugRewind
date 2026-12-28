"""Unit tests for M15 SQLite storage, artifact deduplication, and import validation."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from bugrewind.storage import BugRewindStore, validate_import_bundle


def test_sqlite_store_migrations_dedup_and_persistence(tmp_path: Path) -> None:
    db = tmp_path / "bugrewind.sqlite"
    store = BugRewindStore(db)
    assert store.schema_version() == 1

    store.upsert_repository("repo-1", "demo", {"repository_id": "repo-1", "name": "demo"})
    repos = store.list_repositories()
    assert len(repos) == 1
    assert repos[0]["name"] == "demo"

    digest = store.save_investigation(
        "inv-1",
        "repo-1",
        "Auth defect",
        {"schema_version": "1.0.0", "investigation_id": "inv-1", "repository_id": "repo-1"},
    )
    assert len(digest) == 64
    loaded = store.load_investigation("inv-1")
    assert loaded is not None and loaded["investigation_id"] == "inv-1"

    blob_d1 = store.put_artifact(b"hello world", media_type="text/plain")
    blob_d2 = store.put_artifact(b"hello world", media_type="text/plain")
    assert blob_d1 == blob_d2
    assert store.get_artifact(blob_d1) == b"hello world"
    store.close()


def test_validate_import_bundle_rejects_corrupt_or_bad_version() -> None:
    valid = json.dumps(
        {
            "schema_version": "1.0.0",
            "investigation_id": "inv-1",
            "repository_id": "repo-1",
            "title": "Sample",
        }
    ).encode("utf-8")
    assert validate_import_bundle(valid)["title"] == "Sample"

    with pytest.raises(ValueError, match="Corrupted"):
        validate_import_bundle(b"{not-json")
    with pytest.raises(ValueError, match="Unsupported schema_version"):
        validate_import_bundle(json.dumps({"schema_version": "9.9.9"}).encode("utf-8"))
