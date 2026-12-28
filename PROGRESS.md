# BugRewind Progress Checkpoint

- **Current Milestone**: M02 — Git history engine
- **Branch**: `feat/m02-git-history-engine`
- **Base `main` Commit**: `d578b26` (M01 squash commit)
- **PR Number**: Pending
- **CI Status**: Pending PR
- **Known Blockers**: None.

## Completed Work
- **M00** (`46c1839`): Research, governance, architecture, ADRs, contracts spec, algorithms, experiment protocol, security docs, release checklist.
- **M01** (`d578b26`): Monorepo foundation (`engine/`, `apps/web/`, `packages/contracts/`), CLI `doctor`/`version`, CI workflow.
- **M02**: Safe Git subprocess runner (`hooksPath=/dev/null`, `fsmonitor=false`, `credential.helper=`, `protocol.ext.allow=never`), path/ref/URL security validation, repository inspection, bounded `first_parent`/`full` traversal, tags, rename-aware file history, historical source retrieval, digest caching, CLI `repo inspect` and `history scan`, real Git integration tests.

## Verification
- `uv run ruff format .`, `uv run ruff check .`, `uv run mypy src` (8 source files clean), `uv run pytest -v` (7 passed).

## Exact Next Action
Push M02, open PR, verify exact-head CI, squash merge, and start M03 (`feat/m03-defect-evidence-mining`).
