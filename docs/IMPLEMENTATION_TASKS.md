# Implementation Tasks Breakdown

Each task maps to its milestone branch and acceptance criteria in `PLAN.md`.

## M00: Research & Architecture (`docs/m00-research-architecture`)
- [x] Prior-art research (`RESEARCH.md`)
- [x] Governance (`AGENTS.md`, `PLAN.md`, `PROGRESS.md`)
- [x] Architecture docs (`docs/architecture/*`)
- [x] Contract spec (`docs/contracts/CONTRACTS.md`)
- [x] Algorithm specs (`docs/algorithms/*`)
- [x] Experiment protocol (`docs/experiments/EXPERIMENT_PROTOCOL.md`)
- [x] Security docs (`docs/security/*`)
- [x] Release checklist (`docs/RELEASE_CHECKLIST.md`)

## M01: Monorepo Foundation (`feat/m01-monorepo-foundation`)
- [ ] `engine/` Python package with `uv`, Pydantic v2, Typer CLI (`bugrewind doctor`), pytest, Ruff
- [ ] `apps/web/` React + TypeScript + Vite + Vitest + React Testing Library scaffold
- [ ] `packages/contracts/` initial schema package + cross-runtime validation script
- [ ] `LICENSE` (MIT), `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`
- [ ] `.github/workflows/ci.yml` + PR template + issue templates

## M02–M06: Core Deterministic Analysis Engines
- [ ] M02: Git history engine (safe acquisition, bounded traversal, graph, rename, source retrieval, cache)
- [ ] M03: Defect evidence mining (issues, PRs, commits, releases, reverts, offline records, provenance)
- [ ] M04: Fix & regression test association (multi-fix, Python/JS/TS discovery, heuristic labeling)
- [ ] M05: Introducing commit candidate analysis (conservative SZZ, rename/refactor awareness, ranking)
- [ ] M06: Historical reconstruction & static compatibility analysis (immutable artifacts, missing deps)

## M07–M10: Execution, Transplantation & Detectability
- [ ] M07: Isolated execution engine (Docker/Podman, approval digest, fail-closed, limits, cleanup)
- [ ] M08: Regression test transplantation (exact, mechanical, assisted, baseline/repair validation)
- [ ] M09: Detectability matrix (sampling, failure-signature matching, explicit untested states, cache)
- [ ] M10: Transition localization (sequential, bounded bisect, nonmonotonic detection, intervals)

## M11–M14: Lifecycle, Metrics & Comparative Research
- [ ] M11: Defect lifecycle evidence graph & timeline reconstruction
- [ ] M12: Detection debt metrics with denominators, unknowns, and uncertainty
- [ ] M13: Historical test suite comparison
- [ ] M14: Cross-repository research & aggregate comparison

## M15–M16: Storage & Local API
- [ ] M15: SQLite migrations, content-addressed artifact store, all 20 canonical JSON schemas (Py/TS parity)
- [ ] M16: Loopback FastAPI local API, ephemeral auth, durable jobs, incremental SSE, cancellation

## M17–M18: Frontend Workbench
- [ ] M17: Core frontend (Landing, Static demo, Connected mode, Repo/Defect/Test/Library)
- [ ] M18: Advanced frontend (Candidates, Transplant Lab, Matrix, Lifecycle, Debt, Cross-Repo, Evidence, Monitor, Reports)

## M19–M23: Optional Local AI
- [ ] M19: Ollama provider, embedding abstraction, diagnostics, offline fallback
- [ ] M20: Hybrid RAG (redaction, chunking, SQLite FTS5 + FAISS/Sentence Transformers, cutoff filter)
- [ ] M21: LangChain grounded chains, citation validation, structured reports
- [ ] M22: LangGraph typed investigation workflow, SQLite checkpoints, approval pauses, resume/cancel
- [ ] M23: AI frontend workspace integrated into deterministic workbench

## M24–M27: Evaluation, Hardening, Audit & Release
- [ ] M24: Research evaluation benchmark suite (synthetic vs. real separation)
- [ ] M25: Production hardening, accessibility, GitHub Pages, dependency/license audit, README screenshots
- [ ] M26: Independent audit (`docs/audit/*`)
- [ ] M27: Audit remediation, final verification, release readiness
