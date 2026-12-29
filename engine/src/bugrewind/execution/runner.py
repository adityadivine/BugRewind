"""Safe historical snapshot export and isolated container experiment runner."""

from __future__ import annotations

import io
import subprocess
import tarfile
import tempfile
from pathlib import Path

from bugrewind.contracts import content_digest
from bugrewind.execution import (
    AdaptationMode,
    ApprovalError,
    ExperimentApproval,
    ExperimentPlan,
    execute_approved_plan,
)
from bugrewind.git import GitCommandError, run_git, validate_git_ref
from bugrewind.isolation import IsolationUnavailableError, ResourceLimits, require_container_runtime
from bugrewind.transplantation import ExecutionOutcome, classify_execution_outcome


def _validate_relative_repo_path(rel_path: str) -> str:
    """Reject absolute paths, backslashes escaping root, or parent traversal."""
    cleaned = rel_path.strip().replace("\\", "/")
    if not cleaned or cleaned.startswith("/") or ":" in cleaned:
        raise ValueError("Test file path must be a safe repository-relative path.")
    parts = Path(cleaned).parts
    if any(p in ("..", "") for p in parts):
        raise ValueError("Test file path must not contain traversal segments.")
    return cleaned


def _safe_extract_tar(tar_bytes: bytes, dest_dir: Path) -> None:
    """Extract a Git archive tarball without allowing path traversal or special links."""
    root = dest_dir.resolve()
    with tarfile.open(fileobj=io.BytesIO(tar_bytes), mode="r:") as tf:
        for member in tf.getmembers():
            if member.issym() or member.islnk() or member.isdev():
                continue
            target = (root / member.name).resolve()
            if root != target and root not in target.parents:
                raise ValueError(f"Unsafe archive entry rejected: {member.name}")
            tf.extract(member, path=root)


def _select_runner_command(test_file: str) -> tuple[str, list[str]]:
    """Select container image and test runner command from file extension."""
    lower = test_file.lower()
    if lower.endswith(".py"):
        return "python:3.12-slim", ["python", "-m", "unittest", test_file]
    if lower.endswith((".js", ".mjs", ".cjs", ".ts")):
        return "node:20-alpine", ["node", "--test", test_file]
    raise ValueError(
        f"Unsupported test file extension for automatic container execution: {test_file}"
    )


def _classify_combined_output(
    exit_code: int | None,
    output: str,
    *,
    timed_out: bool = False,
) -> ExecutionOutcome:
    """Extend outcome classification with Node test runner signatures."""
    outcome = classify_execution_outcome(exit_code, output, timed_out=timed_out)
    if outcome != "UNKNOWN":
        return outcome
    lower = output.lower()
    if "err_assertion" in lower or "assertionerror" in lower:
        return "ASSERTION_FAILURE"
    if "err_module_not_found" in lower or "cannot find module" in lower:
        return "IMPORT_FAILURE"
    if "docker: error response" in lower or "executable file not found" in lower:
        return "INFRASTRUCTURE_FAILURE"
    return "UNKNOWN"


def run_transplanted_experiment(
    repo_path: Path,
    *,
    repository_id: str,
    defect_id: str,
    test_file_path: str,
    source_revision: str,
    target_revision: str,
    adaptation_mode: AdaptationMode = "EXACT",
    human_approved: bool = False,
    approved_by: str = "local-user",
) -> dict[str, object]:
    """Export target revision, transplant test file, and execute inside hardened Docker."""
    if not human_approved:
        raise ApprovalError("Explicit human approval is required before executing untrusted code.")
    if not repo_path.is_dir():
        raise FileNotFoundError("Repository path is not a directory.")

    safe_src = validate_git_ref(source_revision)
    safe_dst = validate_git_ref(target_revision)
    safe_test_path = _validate_relative_repo_path(test_file_path)
    image, command = _select_runner_command(safe_test_path)

    # Ensure container runtime is healthy before creating snapshots.
    runtime = require_container_runtime()

    # Recover exact regression test source from source_revision (read-only).
    test_src_res = run_git(repo_path, ["show", f"{safe_src}:{safe_test_path}"])
    test_source = test_src_res.stdout

    # Export target_revision archive bytes (read-only; never modifies repo_path).
    archive_proc = subprocess.run(
        ["git", "-C", str(repo_path), "archive", "--format=tar", safe_dst],
        capture_output=True,
        check=False,
        timeout=30,
    )
    if archive_proc.returncode != 0:
        err = archive_proc.stderr.decode("utf-8", errors="replace").strip()
        raise GitCommandError(
            ["git", "archive", "--format=tar", safe_dst],
            archive_proc.returncode,
            err or "unknown error",
        )

    plan = ExperimentPlan.create(
        repository_id=repository_id,
        test_id=defect_id,
        source_revision=safe_src,
        target_revision=safe_dst,
        command=command,
        container_image=image,
        adaptation_mode=adaptation_mode,
        resource_limits=ResourceLimits(),
    )
    approval = ExperimentApproval.approve(plan, approved_by=approved_by)

    with tempfile.TemporaryDirectory(prefix="bugrewind-exp-") as tmp_str:
        snapshot_dir = Path(tmp_str)
        _safe_extract_tar(archive_proc.stdout, snapshot_dir)

        dst_test_file = (snapshot_dir / safe_test_path).resolve()
        if snapshot_dir.resolve() not in dst_test_file.parents:
            raise ValueError("Transplanted test path escaped temporary snapshot directory.")
        dst_test_file.parent.mkdir(parents=True, exist_ok=True)
        dst_test_file.write_text(test_source, encoding="utf-8")

        timed_out = False
        exit_code: int | None = None
        combined_output = ""
        notes: list[str] = []

        try:
            proc = execute_approved_plan(
                plan,
                approval,
                snapshot_dir,
                preferred_runtime=runtime,
            )
            exit_code = proc.returncode
            combined_output = f"{proc.stdout or ''}\n{proc.stderr or ''}".strip()
        except subprocess.TimeoutExpired as exc:
            timed_out = True
            out_s = (
                exc.stdout.decode("utf-8", errors="replace")
                if isinstance(exc.stdout, bytes)
                else (exc.stdout or "")
            )
            err_s = (
                exc.stderr.decode("utf-8", errors="replace")
                if isinstance(exc.stderr, bytes)
                else (exc.stderr or "")
            )
            combined_output = f"{out_s}\n{err_s}".strip()
            notes.append(f"Container timed out after {plan.resource_limits.timeout_seconds}s.")
        except IsolationUnavailableError:
            raise

    outcome = _classify_combined_output(exit_code, combined_output, timed_out=timed_out)
    raw_digest = content_digest(combined_output.encode("utf-8"))
    excerpt = combined_output[:4000] if combined_output else "(no stdout/stderr output)"

    if outcome == "UNKNOWN" and exit_code not in (0, None):
        notes.append(
            "Nonzero exit code did not match a known failure signature; "
            "BugRewind refuses to label it as a confirmed defect."
        )
    if outcome == "INFRASTRUCTURE_FAILURE":
        notes.append(
            f"Container image '{image}' may not be pulled locally or runtime reported an error."
        )

    return {
        "status": "EXECUTED",
        "plan_id": plan.plan_id,
        "plan_digest": plan.plan_digest,
        "runtime": runtime,
        "container_image": image,
        "command": command,
        "source_revision": safe_src,
        "target_revision": safe_dst,
        "test_file_path": safe_test_path,
        "exit_code": exit_code,
        "outcome": outcome,
        "raw_output_digest": raw_digest,
        "output_excerpt": excerpt,
        "epistemic_category": "EXPERIMENTAL_FINDING",
        "notes": notes,
    }
