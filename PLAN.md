# BugRewind Product & Architecture Plan

## Vision
**BugRewind** (*Rewind history. Rediscover bugs. Rethink detection.*) is a research-grade, open-source software archaeology and retrospective defect detection laboratory that answers how much earlier historical software defects could have been detected using real Git history, controlled regression test transplantation, and reproducible evidence.

## Scope & Non-Goals
### In Scope
- Safe acquisition and bounded analysis of local/public Git repositories.
- Defect evidence mining (issues, PRs, commits, releases, reverts, offline records).
- Multi-fix, partial-fix, and regression test association (pytest, unittest, Jest, Vitest, Node test runner).
- Conservative SZZ-style candidate introduction analysis with rename/refactoring awareness.
- Historical test reconstruction and static compatibility classification.
- Isolated containerized execution (Docker/Podman) with immutable approved plans.
- Exact, mechanical, and approved assisted test transplantation.
- Flagship historical detectability matrix and nonmonotonic transition localization.
- Defect lifecycle graph, detection debt metrics, historical suite comparison, and cross-repository analysis.
- Versioned canonical JSON schemas (Python + TypeScript parity), SQLite + content-addressed artifact store.
- Loopback-authenticated FastAPI local API with durable jobs and incremental SSE.
- React + TypeScript workbench (Static GitHub Pages mode + Connected mode).
- Optional local AI (Ollama, SQLite FTS5 + FAISS + Sentence Transformers hybrid RAG, LangChain, LangGraph).
- Reproducible benchmark suite, security hardening, independent audit, and remediation.

### Explicit Non-Goals
Not a generic issue tracker, vulnerability scanner, static analyzer, coverage dashboard, synthetic bug generator, AI code repair assistant, GitHub activity visualizer, `git bisect` replacement, or generic test runner.

## Research Differentiation
Connects historical defect evidence, regression test provenance, retrospective compatibility, test transplantation, observed detectability, documentary reporting, lifecycle reconstruction, explicit hindsight boundaries, cross-repository research, and reproducible evidence in one unified laboratory.

## Milestone Dependency Graph
```text
M00 (Research & Arch)
  └─> M01 (Monorepo Foundation)
        ├─> M02 (Git History Engine)
        │     └─> M03 (Defect Evidence Mining)
        │           └─> M04 (Fix & Test Association)
        │                 ├─> M05 (Introducing Commit Analysis)
        │                 └─> M06 (Historical Reconstruction)
        │                       └─> M07 (Isolated Execution Engine)
        │                             └─> M08 (Regression Transplantation)
        │                                   └─> M09 (Detectability Matrix)
        │                                         ├─> M10 (Transition Localization)
        │                                         ├─> M11 (Defect Lifecycle)
        │                                         │     └─> M12 (Detection Debt)
        │                                         └─> M13 (Historical Suite Comparison)
        │                                               └─> M14 (Cross-Repository Research)
        └─> M15 (Storage & Canonical Contracts)
              └─> M16 (Local API)
                    ├─> M17 (Core Frontend)
                    │     └─> M18 (Advanced Frontend)
                    └─> M19 (Local AI Foundation)
                          └─> M20 (Hybrid RAG)
                                └─> M21 (LangChain Intelligence)
                                      └─> M22 (LangGraph Investigations)
                                            └─> M23 (AI Frontend Workspace)
                                                  └─> M24 (Research Evaluation)
                                                        └─> M25 (Production Hardening)
                                                              └─> M26 (Independent Audit)
                                                                    └─> M27 (Audit Remediation & Release)
```

## Detailed Milestones & Acceptance Criteria
- **M00**: Research, architecture, threat model, contracts spec, AGENTS/PLAN/PROGRESS.
- **M01**: Monorepo foundation (`engine/`, `apps/web/`, `packages/contracts/`), CLI skeleton, CI, MIT license.
- **M02**: Safe Git acquisition, bounded traversal, commit graph, merge/rename handling, source access, caching.
- **M03**: Defect evidence mining (commits, issues, PRs, releases, reverts, offline JSON) with distinct timestamps.
- **M04**: Fix commit & regression test association (pytest/unittest/Jest/Vitest/Node) with heuristic labeling.
- **M05**: Conservative SZZ-style introducing commit candidate analysis with refactoring/movement awareness.
- **M06**: Historical test reconstruction (source, imports, fixtures, helpers, snapshots) & static compatibility engine.
- **M07**: Isolated Docker/Podman execution engine, immutable plans, approval gate, limits, fail-closed policy.
- **M08**: Test transplantation (exact, mechanical, approved assisted), structured results, baseline/repair validation.
- **M09**: Detectability matrix with revision sampling, failure-signature matching, and explicit untested cells.
- **M10**: Transition localization (sequential, bounded bisect, nonmonotonic detection, candidate intervals).
- **M11**: Defect lifecycle evidence graph preserving source/publication/observation/acquisition timestamps.
- **M12**: Detection debt metrics with explicit denominators, intervals, unknowns, and uncertainty.
- **M13**: Historical test suite comparison separating observed detection from inferred coverage.
- **M14**: Cross-repository research with isolated identities, compatible denominators, and selection-bias notes.
- **M15**: SQLite migrations, content-addressed artifact store, import/export, Python/TS contract parity.
- **M16**: Loopback FastAPI local API, ephemeral auth, durable jobs, incremental SSE, cancellation.
- **M17**: Core React workbench (Landing, Static demo, Connected mode, Repo/Defect/Test/Library).
- **M18**: Advanced workbench (Candidates, Transplant Lab, Detectability Matrix, Lifecycle, Debt, Cross-Repo, Evidence, Monitor, Reports).
- **M19**: Optional Ollama integration, embedding abstraction, diagnostics, offline fallback.
- **M20**: Hybrid RAG (chunking, redaction, SQLite FTS5 + FAISS/Sentence Transformers, historical cutoff filter).
- **M21**: Real LangChain chains, structured QA, citation verification, grounded report generation.
- **M22**: Real LangGraph bounded investigation workflow with SQLite checkpoints, approval pauses, resume/cancel.
- **M23**: AI frontend workspace integrated into workbench with streaming, citations, proposals, approval controls.
- **M24**: Reproducible research evaluation benchmark suite (separate synthetic vs. real results).
- **M25**: Security/perf hardening, accessibility, GitHub Pages, dependency/license audit, README screenshots.
- **M26**: Independent audit across all requirements, scientific validity, security, AI, tests, and docs.
- **M27**: Audit remediation, regression tests, final browser/security/CI verification, release readiness.

## Testing, Security & Deployment Strategy
- **Testing**: Unit, integration (real synthetic Git repos), contract parity, security/adversarial, API/SSE, Vitest/RTL, Playwright browser verification, optional real-AI opt-in tests.
- **Security**: Zero host execution of untrusted repo code, explicit approval digests, fail-closed container isolation, loopback auth, CSP/origin/host validation, secret redaction, CSV/HTML injection protection.
- **Deployment**: GitHub Actions (free tier, pinned actions, least privilege) + GitHub Pages for Static mode; local `uv` + `pnpm` for Connected mode.
