# BugRewind Data Flow

```text
Repository Input (local path / URL / ref)
  → Repo Validation & Safe Controlled Workspace
  → Bounded History Scan → Revision Graph + Content Digests
  → Evidence Mining (commits, issues, PRs, releases, reverts)
  → Fix Association (DOCUMENTED / STRONG / CANDIDATE / UNRELATED / UNKNOWN)
  → Regression Test Discovery (pytest / unittest / Jest / Vitest / Node)
  → [Branch A] Introducing Commit Candidate Analysis (SZZ-style blame)
  → [Branch B] Historical Test Reconstruction → Static Compatibility Check
  → Transplantation Plan (exact / mechanical / assisted)
  → Immutable Experiment Plan (SHA-256 digest)
  → Explicit Human Approval Gate (AI blocked)
  → Isolated Container Execution (non-root, no net, limits)
  → Structured Execution Result + Failure Signature Comparison
  → Detectability Observation → Detectability Matrix (no interpolation)
  → Transition Localization (nonmonotonic-safe)
  → Defect Lifecycle Graph & Detection Debt Metrics
  → Evidence Store (SQLite + Content-Addressed Blobs)
  → Exports (JSON / CSV / Markdown / Safe HTML) & Optional Local AI RAG
```

## Epistemic Flow Guarantees
- Every downstream artifact carries `evidence_ids`, `epistemic_category`, `source_timestamp`, `observation_timestamp`, and `acquisition_timestamp`.
- Static predictions (`STATIC_INFERENCE`) are never overwritten onto or conflated with execution outcomes (`EXPERIMENTAL_FINDING`).
- Historical knowledge-availability queries filter strictly on `source_timestamp <= cutoff_timestamp`, excluding later reports, fixes, and observations.
