"""Local Ollama provider interface with offline-safe diagnostics (no cloud APIs)."""

from __future__ import annotations

import httpx
from pydantic import BaseModel, ConfigDict, Field


class OllamaStatus(BaseModel):
    """Availability status of a local Ollama daemon."""

    model_config = ConfigDict(frozen=True)

    available: bool
    base_url: str
    installed_models: list[str] = Field(default_factory=list)
    error: str | None = None


def check_ollama(
    base_url: str = "http://127.0.0.1:11434",
    *,
    timeout_seconds: float = 2.0,
) -> OllamaStatus:
    """Probe a local Ollama daemon without downloading models or calling cloud APIs."""
    try:
        with httpx.Client(timeout=timeout_seconds) as client:
            resp = client.get(f"{base_url.rstrip('/')}/api/tags")
            if resp.status_code != 200:
                return OllamaStatus(
                    available=False,
                    base_url=base_url,
                    error=f"HTTP {resp.status_code}",
                )
            data = resp.json()
            models = [m.get("name", "") for m in data.get("models", []) if m.get("name")]
            return OllamaStatus(available=True, base_url=base_url, installed_models=sorted(models))
    except (httpx.HTTPError, OSError, ValueError) as exc:
        return OllamaStatus(available=False, base_url=base_url, error=str(exc))
