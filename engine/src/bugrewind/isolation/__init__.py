"""Container isolation policy, runtime probing, and hardened command construction."""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict

ContainerRuntime = Literal["docker", "podman"]


class IsolationUnavailableError(RuntimeError):
    """Raised when required container isolation is unavailable (fail-closed)."""


class ResourceLimits(BaseModel):
    """Explicit resource limits applied to every isolated execution container."""

    model_config = ConfigDict(frozen=True)

    cpus: float = 1.0
    memory_mb: int = 512
    pids_limit: int = 128
    timeout_seconds: int = 60
    max_output_bytes: int = 1_048_576


def detect_container_runtime(preferred: ContainerRuntime | None = None) -> ContainerRuntime | None:
    """Probe Docker or Podman availability without failing silently to host execution."""
    candidates: list[ContainerRuntime] = [preferred] if preferred else ["docker", "podman"]
    for rt in candidates:
        exe = shutil.which(rt)
        if not exe:
            continue
        args = [exe, "info", "--format", "{{.ServerVersion}}"] if rt == "docker" else [exe, "info"]
        try:
            proc = subprocess.run(args, capture_output=True, text=True, timeout=5, check=False)
            if proc.returncode == 0:
                return rt
        except (OSError, subprocess.SubprocessError):
            continue
    return None


def require_container_runtime(preferred: ContainerRuntime | None = None) -> ContainerRuntime:
    """Return an available container runtime or fail closed."""
    rt = detect_container_runtime(preferred)
    if rt is None:
        raise IsolationUnavailableError(
            "No healthy Docker or Podman runtime available. "
            "Untrusted execution fails closed and will not run on the host."
        )
    return rt


def build_hardened_container_command(
    runtime: ContainerRuntime,
    *,
    image: str,
    workspace_dir: Path,
    command: list[str],
    limits: ResourceLimits,
    network_policy: Literal["none"] = "none",
    environment: dict[str, str] | None = None,
) -> list[str]:
    """Construct a hardened Docker/Podman argv array with zero privileged mounts."""
    if network_policy != "none":
        raise ValueError("Default isolation requires network_policy='none'.")
    ws_resolved = workspace_dir.resolve()
    argv: list[str] = [
        runtime,
        "run",
        "--rm",
        "--user",
        "65534:65534",
        "--cap-drop=ALL",
        "--security-opt=no-new-privileges",
        "--network=none",
        "--read-only",
        "--tmpfs",
        "/tmp:rw,noexec,nosuid,size=64m",
        f"--cpus={limits.cpus}",
        f"--memory={limits.memory_mb}m",
        f"--pids-limit={limits.pids_limit}",
        "-v",
        f"{ws_resolved}:/workspace:ro",
        "-w",
        "/workspace",
    ]
    for key, val in sorted((environment or {}).items()):
        argv.extend(["-e", f"{key}={val}"])
    argv.append(image)
    argv.extend(command)
    return argv
