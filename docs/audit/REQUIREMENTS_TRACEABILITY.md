# Requirements Traceability Matrix (Updated M27)

| Milestone | Scope | Status | Primary Evidence |
|---|---|---|---|
| M00 | Prior-art research, governance, architecture, ADRs, threat model | `VERIFIED_COMPLETE` | PR #1 (`46c1839`) |
| M01 | Monorepo foundation (`engine/`, `apps/web/`, `packages/contracts/`), CLI `doctor`, CI | `VERIFIED_COMPLETE` | PR #2 (`d578b26`) |
| M02 | Safe Git history engine, bounded traversal, tags, renames, source access, cache | `VERIFIED_COMPLETE` | PR #3 (`d35e63e`), `test_git_history.py` |
| M03 | Defect evidence mining, distinct timestamps, reverts, offline import | `VERIFIED_COMPLETE` | PR #4 (`8104490`), `test_mining.py` |
| M04 | Fix classification & Python/JS/TS regression test discovery | `VERIFIED_COMPLETE` | PR #5 (`5de0bb5`), `test_associations.py` |
| M05 | Conservative SZZ-style introducing commit candidate analysis | `VERIFIED_COMPLETE` | PR #6 (`627e8c8`), `test_introduction.py` |
| M06 | Historical test reconstruction & static compatibility analysis | `VERIFIED_COMPLETE` | PR #7 (`f053607`), `test_reconstruction.py` |
| M07 | Fail-closed container isolation & immutable human approval gate | `VERIFIED_COMPLETE` | PR #8 (`4ca7bf3`), `test_isolation.py` |
| M08 | Test transplantation (exact/mechanical/assisted) & 20-class outcome taxonomy | `VERIFIED_COMPLETE` | PR #9 (`6c045d3`), `test_transplantation.py` |
| M09 | Detectability matrix, signature matching, strict non-interpolation | `VERIFIED_COMPLETE` | PR #10 (`bed28d0`), `test_detectability.py` |
| M10 | Nonmonotonic-safe transition localization & bounded bisect guard | `VERIFIED_COMPLETE` | PR #11 (`bf791ce`), `test_localization.py` |
| M11 | Defect lifecycle graph & hindsight cutoff filtering | `VERIFIED_COMPLETE` | PR #12 (`623e48d`), `test_lifecycles.py` |
| M12 | Scoped detection debt metrics with denominators & unknowns | `VERIFIED_COMPLETE` | PR #13 (`ac0e6aa`), `test_debt.py` |
| M13 | Historical test suite comparison | `VERIFIED_COMPLETE` | PR #14 (`85720b4`), `test_suite_comparison.py` |
| M14 | Cross-repository research aggregation & bias notes | `VERIFIED_COMPLETE` | PR #15 (`04c22e9`), `test_cross_repo.py` |
| M15 | SQLite storage, blob store, import validation, 20 JSON schemas | `VERIFIED_COMPLETE` | PR #16 (`12fb787`), `test_storage.py` |
| M16 | Loopback FastAPI local API, auth, Host/Origin guards, SSE | `VERIFIED_COMPLETE` | PR #17 (`2ac52df`), `test_api.py` |
| M17 | Core interactive React workbench (Static mode, matrix inspector, import/export) | `VERIFIED_COMPLETE` | PR #18 (`6b6b7fc`), `App.test.tsx` |
| M18 | Connected loopback client, Transplantation Lab UI, Cross-Repo, safe CSV/MD/HTML exports | `VERIFIED_COMPLETE` | PR #21 (`405034e`), `App.test.tsx` |
| M19 | Optional local Ollama diagnostics & offline-safe fallback | `VERIFIED_COMPLETE` | PR #19 (`52f3d0b`), `test_ai_retrieval.py` |
| M20 | Persistent SQLite FTS5 RAG, redaction, cutoff filter (FAISS optional/pending) | `PARTIALLY_IMPLEMENTED` | PR #19 (`52f3d0b`), `test_ai_retrieval.py` |
| M21 | Real LangChain `ChatPromptTemplate` + `RunnableLambda` grounded chain | `VERIFIED_COMPLETE` | PR #22 (`f1f2ef1`), `test_ai_langgraph.py` |
| M22 | Real LangGraph `StateGraph` workflow, `MemorySaver` checkpoints & approval pause | `VERIFIED_COMPLETE` | PR #22 (`f1f2ef1`), `test_ai_langgraph.py` |
| M23 | AI Assistant frontend workspace with cutoff date filter & abstention | `VERIFIED_COMPLETE` | PR #23 (`3d01ce6`), `App.test.tsx` |
| M24 | Reproducible synthetic evaluation harness (real-repo eval pending) | `PARTIALLY_IMPLEMENTED` | PR #24 (`d103f1f`), `run_synthetic_eval.py` |
| M25 | GitHub Pages deploy workflow & accurate README roadmap | `VERIFIED_COMPLETE` | PR #25 (`58962d2`), `pages.yml` |
| M26 | Independent audit report & remediation plan | `VERIFIED_COMPLETE` | PR #20 (`a278d35`) |
| M27 | Audit remediation & release readiness report | `VERIFIED_COMPLETE` | This PR (#26) |
