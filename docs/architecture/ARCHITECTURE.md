# BugRewind Architecture

## High-Level System Architecture
```text
                  React Workbench (apps/web)
               [Static Mode]  [Connected Mode]
                      │               │
                      │         Loopback HTTP + SSE
                      │         (ephemeral token)
                      ▼               ▼
              IndexedDB Cache    Local API (FastAPI)
                                      │
                             Investigation Engine
                             (engine/src/bugrewind)
                      ┌───────────────┼───────────────┐
                      ▼               ▼               ▼
               Git History     Defect Mining    Test Discovery
                      │               │               │
                      └───────────────┼───────────────┘
                                      ▼
                        Historical Reconstruction &
                          Compatibility Analysis
                                      │
                     Immutable Experiment Plan + Approval
                                      │
                          Isolated Execution Engine
                       (Docker / Podman, fail-closed)
                                      │
                        Detectability Matrix &
                       Transition Localization
                                      │
                        SQLite + Content-Addressed
                              Artifact Store
                      ┌───────────────┴───────────────┐
                      ▼                               ▼
               Research Reports              Optional Local AI
            (JSON/CSV/MD/Safe HTML)     Hybrid RAG (FTS5 + FAISS)
                                          LangChain + LangGraph
                                                Ollama
```

## Core Subsystems
1. **Git History Engine** (`repositories/`, `git/`, `history/`): Read-only safe inspection, bounded traversal, commit graph, merge/rename awareness, controlled workspaces.
2. **Evidence & Association** (`mining/`, `defects/`, `issues/`, `fixes/`, `tests/`, `associations/`, `parsers/`): Documentary evidence, multi-fix linking, syntax-aware Python/JS/TS regression test discovery.
3. **Introduction Analysis** (`introduction/`): Conservative SZZ-style blame, code movement/refactoring awareness, ranked candidates.
4. **Reconstruction & Compatibility** (`reconstruction/`, `compatibility/`): Exact test source + dependency closure recovery; static compatibility classification.
5. **Isolated Execution** (`isolation/`, `execution/`): Docker/Podman sandbox, non-root, no network by default, resource limits, immutable plan approval digest.
6. **Transplantation & Detectability** (`transplantation/`, `detectability/`, `localization/`): Exact/mechanical/assisted transplantation, failure-signature matching, detectability matrix, nonmonotonic transition localization.
7. **Lifecycle & Metrics** (`lifecycles/`, `debt/`, `comparisons/`): Evidence graph, detection debt with explicit denominators, historical suite comparison, cross-repository research.
8. **Storage & Contracts** (`contracts/`, `storage/`, `evidence/`, `reports/`): 20 versioned JSON Schemas, SQLite with migrations, content-addressed blob store.
9. **Local API & Jobs** (`api/`, `jobs/`, `security/`): Loopback FastAPI, durable SQLite jobs, incremental SSE, origin/host/auth checks.
10. **Optional AI** (`ai/`): Ollama provider, hybrid RAG (FTS5 + FAISS + Sentence Transformers), LangChain chains with citation checks, LangGraph bounded investigation workflow.

## Monorepo Boundaries
- `packages/contracts/` is the single source of truth for canonical JSON Schemas.
- `engine/` never imports from `apps/web/`.
- `apps/web/` communicates with `engine/` exclusively over the versioned loopback API (Connected mode) or imports validated JSON artifacts (Static mode).
- Deterministic engine must have zero runtime dependency on `ai/` optional extras.
