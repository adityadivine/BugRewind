"""Canonical contracts, epistemic categories, and deterministic hashing helpers."""

from __future__ import annotations

import hashlib
import json
from enum import StrEnum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class EpistemicCategory(StrEnum):
    """Explicit epistemic classification attached to findings and evidence."""

    OBSERVED = "OBSERVED"
    DOCUMENTED = "DOCUMENTED"
    DETERMINISTIC_FINDING = "DETERMINISTIC_FINDING"
    EXPERIMENTAL_FINDING = "EXPERIMENTAL_FINDING"
    STATIC_INFERENCE = "STATIC_INFERENCE"
    HEURISTIC_ASSOCIATION = "HEURISTIC_ASSOCIATION"
    AI_INTERPRETATION = "AI_INTERPRETATION"
    HYPOTHESIS = "HYPOTHESIS"
    UNKNOWN = "UNKNOWN"
    INCONCLUSIVE = "INCONCLUSIVE"


def canonical_json(data: Any) -> str:
    """Serialize data deterministically for content digests."""
    return json.dumps(data, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def content_digest(data: Any) -> str:
    """Return SHA-256 hex digest of canonical JSON representation."""
    payload = data if isinstance(data, bytes) else canonical_json(data).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


class ContractModel(BaseModel):
    """Base model for versioned BugRewind contracts."""

    model_config = ConfigDict(extra="forbid", frozen=True)
    schema_version: str = Field(default="1.0.0")
