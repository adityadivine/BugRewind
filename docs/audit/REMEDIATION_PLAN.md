# Remediation Plan (Post-M26 Audit)

Priority order for continuing autonomous development toward full v1.0 release:
1. **P1 (M18)**: Wire React workbench Connected mode to M16 FastAPI (`Authorization: Bearer`, SSE job stream), add Transplantation Lab preview, Cross-Repository view, and safe CSV/Markdown/HTML report exports.
2. **P1 (M15 parity)**: Expand the 20 JSON Schemas in `packages/contracts/schemas/` with full property definitions and add TypeScript Zod validation tests.
3. **P1 (M25)**: Add `.github/workflows/pages.yml` for GitHub Pages static deployment, Playwright viewport/accessibility verification, and real README screenshots.
4. **P2 (M20–M22)**: Add optional `faiss-cpu` + `sentence-transformers` semantic index fused via RRF with FTS5, real LangChain explanation chains, and real LangGraph checkpointed workflow with human approval pauses.
5. **P2 (M23)**: Integrate AI assistant panel (Ollama status, model selector, cutoff date, citations, proposals) into React workbench.
6. **P2 (M24)**: Add reproducible synthetic and real-repository benchmark harnesses under `benchmarks/` keeping synthetic vs. real metrics strictly separate.
7. **P2 (M07 live)**: Add opt-in CI/local integration test executing a pinned minimal Docker image against a synthetic fixture.
