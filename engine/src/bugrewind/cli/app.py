"""BugRewind command-line interface."""

from __future__ import annotations

import json
import platform
import shutil
import subprocess
from pathlib import Path
from typing import Annotated

import typer

from bugrewind import __tagline__, __version__
from bugrewind.history import TraversalMode, scan_history
from bugrewind.repositories import inspect_local_repository

app = typer.Typer(
    name="bugrewind",
    help=f"BugRewind — {__tagline__}",
    no_args_is_help=True,
)
repo_app = typer.Typer(help="Inspect and validate repositories.")
history_app = typer.Typer(help="Scan bounded Git revision histories.")
app.add_typer(repo_app, name="repo")
app.add_typer(history_app, name="history")


def _probe_binary(name: str, args: list[str]) -> dict[str, object]:
    path = shutil.which(name)
    if not path:
        return {"available": False, "path": None, "version": None}
    try:
        proc = subprocess.run(
            [path, *args],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        raw = (proc.stdout or proc.stderr).strip()
        version = raw.splitlines()[0] if raw else None
        return {"available": proc.returncode == 0, "path": path, "version": version}
    except (OSError, subprocess.SubprocessError) as exc:
        return {"available": False, "path": path, "version": str(exc)}


@app.command()
def version(
    json_output: Annotated[bool, typer.Option("--json", help="Emit JSON output.")] = False,
) -> None:
    """Print BugRewind version information."""
    payload = {"name": "bugrewind", "version": __version__, "tagline": __tagline__}
    if json_output:
        typer.echo(json.dumps(payload, indent=2))
    else:
        typer.echo(f"BugRewind {__version__} — {__tagline__}")


@app.command()
def doctor(
    json_output: Annotated[bool, typer.Option("--json", help="Emit JSON output.")] = False,
) -> None:
    """Inspect local environment readiness (Python, Git, container isolation)."""
    git_info = _probe_binary("git", ["--version"])
    docker_info = _probe_binary("docker", ["info", "--format", "{{.ServerVersion}}"])
    podman_info = _probe_binary("podman", ["--version"])

    isolation_ready = bool(docker_info["available"] or podman_info["available"])
    report: dict[str, object] = {
        "bugrewind_version": __version__,
        "python": platform.python_version(),
        "platform": platform.platform(),
        "git": git_info,
        "docker": docker_info,
        "podman": podman_info,
        "isolation_ready": isolation_ready,
        "ai_required": False,
        "note": (
            "Container isolation available."
            if isolation_ready
            else "No active container runtime detected; untrusted execution will fail closed."
        ),
    }

    if json_output:
        typer.echo(json.dumps(report, indent=2))
        return

    git_status = "OK" if git_info["available"] else "MISSING"
    docker_status = "OK" if docker_info["available"] else "UNAVAILABLE"
    podman_status = "OK" if podman_info["available"] else "UNAVAILABLE"
    typer.echo(f"BugRewind {__version__} Doctor")
    typer.echo(f"  Python:   {report['python']} ({report['platform']})")
    typer.echo(f"  Git:      {git_status} ({git_info['version']})")
    typer.echo(f"  Docker:   {docker_status} ({docker_info['version']})")
    typer.echo(f"  Podman:   {podman_status} ({podman_info['version']})")
    typer.echo(f"  Isolation ready: {'YES' if isolation_ready else 'NO (fail-closed)'}")
    typer.echo(f"  {report['note']}")


@repo_app.command("inspect")
def repo_inspect(
    path: Annotated[Path, typer.Argument(help="Path to local Git repository.")],
) -> None:
    """Inspect a local Git repository without modifying it."""
    record = inspect_local_repository(path)
    typer.echo(record.model_dump_json(indent=2))


@history_app.command("scan")
def history_scan(
    path: Annotated[Path, typer.Argument(help="Path to local Git repository.")],
    ref: Annotated[str, typer.Option("--ref", help="Git ref or commit to scan.")] = "HEAD",
    max_commits: Annotated[int, typer.Option("--max-commits", help="Maximum commits.")] = 50,
    mode: Annotated[
        TraversalMode, typer.Option("--mode", help="Traversal mode: first_parent or full.")
    ] = "full",
) -> None:
    """Run a bounded read-only Git history scan and emit JSON."""
    result = scan_history(path, ref=ref, max_commits=max_commits, mode=mode)
    typer.echo(result.model_dump_json(indent=2))


LOOPBACK_HOSTS = {"127.0.0.1", "localhost", "::1"}


@app.command()
def serve(
    host: Annotated[
        str, typer.Option("--host", help="Loopback bind host (127.0.0.1, localhost, or ::1).")
    ] = "127.0.0.1",
    port: Annotated[int, typer.Option("--port", help="Loopback port.")] = 8765,
) -> None:
    """Start the authenticated loopback-only FastAPI local engine."""
    if host not in LOOPBACK_HOSTS:
        raise typer.BadParameter(
            f"Refusing non-loopback host {host!r}. Only {sorted(LOOPBACK_HOSTS)} allowed."
        )
    try:
        import uvicorn  # type: ignore[import-not-found]
    except ImportError as exc:
        typer.echo(
            "uvicorn is not installed. Install with: uv sync --extra api",
            err=True,
        )
        raise typer.Exit(code=1) from exc

    from bugrewind.api import create_app, generate_ephemeral_token

    token = generate_ephemeral_token()
    api_app = create_app(auth_token=token)
    try:
        from rich.console import Console
        from rich.panel import Panel

        console = Console()
        banner = (
            f"[bold]Engine URL[/bold]    http://{host}:{port}\n"
            f"[bold]Web UI[/bold]        http://localhost:5173/#/settings\n\n"
            f"[bold]Session Token[/bold] [bold green]{token}[/bold green]\n\n"
            f"[dim]Copy the token above into Engine and settings. "
            f"Press Ctrl+C to stop (token invalidates automatically).[/dim]"
        )
        console.print(Panel(banner, title=f"BugRewind {__version__} Local Engine", expand=False))
    except ImportError:
        typer.echo(f"BugRewind Local API starting on http://{host}:{port}")
        typer.echo(f"Ephemeral session bearer token: {token}")
        typer.echo("Open web UI: http://localhost:5173/#/settings")
    uvicorn.run(api_app, host=host, port=port, log_level="warning")


def main() -> None:
    """Entrypoint for the bugrewind console script."""
    app()
