"""Immutable historical regression test reconstruction."""

from __future__ import annotations

import ast
from pathlib import Path

from pydantic import Field

from bugrewind.contracts import ContractModel, EpistemicCategory, content_digest
from bugrewind.history import get_historical_file


class ReconstructionArtifact(ContractModel):
    """Immutable reconstructed regression test artifact with provenance and imports."""

    reconstruction_id: str
    repository_id: str
    test_id: str
    source_revision: str
    file_path: str
    source_content: str
    source_digest: str
    imported_modules: list[str] = Field(default_factory=list)
    imported_symbols: list[str] = Field(default_factory=list)
    missing_dependencies: list[str] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)
    epistemic_category: EpistemicCategory = EpistemicCategory.OBSERVED


def _extract_python_imports(source: str) -> tuple[list[str], list[str]]:
    modules: set[str] = set()
    symbols: set[str] = set()
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return [], []
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                modules.add(alias.name.split(".")[0])
        elif isinstance(node, ast.ImportFrom) and node.module:
            modules.add(node.module.split(".")[0])
            for alias in node.names:
                symbols.add(f"{node.module}:{alias.name}")
    return sorted(modules), sorted(symbols)


def reconstruct_regression_test(
    repo_path: Path,
    *,
    repository_id: str,
    test_id: str,
    source_revision: str,
    file_path: str,
    available_dependencies: set[str] | None = None,
) -> ReconstructionArtifact:
    """Recover exact test source from a historical revision without modifying the repo."""
    source = get_historical_file(repo_path, source_revision, file_path)
    modules, symbols = _extract_python_imports(source) if file_path.endswith(".py") else ([], [])
    missing: list[str] = []
    if available_dependencies is not None:
        missing = sorted(m for m in modules if m not in available_dependencies)

    limitations: list[str] = []
    if not file_path.endswith(".py"):
        limitations.append("Static import closure extraction currently supports Python AST only.")
    if missing:
        limitations.append(f"Missing dependencies declared or unresolved: {', '.join(missing)}.")

    source_digest = content_digest(source.encode("utf-8"))
    rec_key = {
        "repo": repository_id,
        "test": test_id,
        "rev": source_revision,
        "sha": source_digest,
    }
    rec_id = f"rec-{content_digest(rec_key)[:12]}"
    return ReconstructionArtifact(
        reconstruction_id=rec_id,
        repository_id=repository_id,
        test_id=test_id,
        source_revision=source_revision,
        file_path=file_path,
        source_content=source,
        source_digest=source_digest,
        imported_modules=modules,
        imported_symbols=symbols,
        missing_dependencies=missing,
        limitations=limitations,
    )
