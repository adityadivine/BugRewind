# Architectural Decision Records (ADRs)

## ADR-001: Local-First Monorepo with Zero Mandatory Paid Infrastructure
- **Decision**: Python (`uv`) core engine + React/TypeScript (`Vite`) frontend + shared JSON Schemas + SQLite + optional Ollama.
- **Rationale**: Eliminates recurring cloud/API costs, maximizes reproducibility, and preserves privacy for analyzed repositories.

## ADR-002: Deterministic Core Independent of AI
- **Decision**: AI packages (`ollama`, `langchain`, `langgraph`, `faiss`, `sentence-transformers`) are optional extras. All core investigation workflows execute deterministically without AI.
- **Rationale**: Scientific reproducibility requires deterministic baseline evidence; AI is strictly an interpretive layer.

## ADR-003: Fail-Closed Containerized Execution & Immutable Approval Digest
- **Decision**: Untrusted repository code and transplanted tests run only inside Docker/Podman containers with explicit user approval bound to a SHA-256 digest of the immutable experiment plan. If container isolation is unavailable, execution fails closed.
- **Rationale**: Prevents arbitrary code execution on the host and prevents prompt-injection or plan-mutation bypasses.

## ADR-004: Explicit Epistemic Categorization & No Interpolation
- **Decision**: Every finding carries an epistemic category (`OBSERVED`, `DOCUMENTED`, `DETERMINISTIC_FINDING`, `EXPERIMENTAL_FINDING`, `STATIC_INFERENCE`, `HEURISTIC_ASSOCIATION`, `AI_INTERPRETATION`, `HYPOTHESIS`, `UNKNOWN`, `INCONCLUSIVE`). Untested matrix cells remain explicitly untested.
- **Rationale**: Prevents overclaiming retrospective detectability as historical foreseeability or misclassifying infrastructure errors as product defects.

## ADR-005: Dual-Mode Frontend (Static + Connected)
- **Decision**: Build one React app supporting Static mode (GitHub Pages: demo, artifact import, matrix/lifecycle exploration, IndexedDB) and Connected mode (live local FastAPI engine with SSE).
- **Rationale**: Users can inspect real research artifacts immediately with zero install, or connect a local engine for live archaeology.

## ADR-006: Versioned JSON Schemas for Cross-Runtime Parity
- **Decision**: Define 20 canonical `*-v1.json` schemas in `packages/contracts/schemas/` validated by both Python (Pydantic v2) and TypeScript (Zod / JSON Schema tests).
- **Rationale**: Guarantees portable, long-lived, tamper-evident investigation artifacts.
