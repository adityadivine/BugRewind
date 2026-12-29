"""Safe Git CLI wrapper that never mutates investigated repositories."""

from __future__ import annotations

import os
import subprocess
from dataclasses import dataclass
from pathlib import Path

from bugrewind.security import SecurityViolationError

SAFE_GIT_CONFIG: tuple[str, ...] = (
    "-c",
    "core.hooksPath=/dev/null",
    "-c",
    "core.fsmonitor=false",
    "-c",
    "core.pager=cat",
    "-c",
    "credential.helper=",
    "-c",
    "protocol.ext.allow=never",
)


class GitCommandError(RuntimeError):
    """Raised when a Git command fails or times out."""

    def __init__(self, args: list[str], returncode: int, stderr: str) -> None:
        self.args_list = args
        self.returncode = returncode
        self.stderr = stderr
        super().__init__(f"git {' '.join(args)} failed (exit {returncode}): {stderr.strip()}")


@dataclass(frozen=True)
class GitResult:
    """Structured result from a safe Git subprocess invocation."""

    stdout: str
    stderr: str
    returncode: int


def validate_git_ref(ref: str) -> str:
    """Reject empty refs, option injection (leading '-'), and whitespace/control chars."""
    if not ref or ref.startswith("-") or any(ch.isspace() or ord(ch) < 32 for ch in ref):
        raise SecurityViolationError(f"Unsafe Git revision or ref: {ref!r}")
    return ref


def run_git(
    repo_path: Path,
    args: list[str],
    *,
    timeout_seconds: float = 30.0,
    check: bool = True,
) -> GitResult:
    """Run a read-only Git command using an explicit argv array with unsafe features disabled."""
    if not repo_path.is_dir():
        raise FileNotFoundError(
            f"Repository path does not exist or is not a directory: {repo_path}"
        )

    cmd = ["git", *SAFE_GIT_CONFIG, "-C", str(repo_path), *args]
    env = {
        **os.environ,
        "GIT_CONFIG_NOSYSTEM": "1",
        "GIT_TERMINAL_PROMPT": "0",
        "GIT_ASKPASS": "",
        "LC_ALL": "C",
    }
    try:
        proc = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            env=env,
            timeout=timeout_seconds,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise GitCommandError(args, -1, f"Timed out after {timeout_seconds}s") from exc

    result = GitResult(stdout=proc.stdout, stderr=proc.stderr, returncode=proc.returncode)
    if check and proc.returncode != 0:
        raise GitCommandError(args, proc.returncode, proc.stderr)
    return result
