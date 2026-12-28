# Canonical Contracts Specification

All contracts are versioned JSON documents (`schema_version: "1.0.0"`) stored in `packages/contracts/schemas/`.

## Planned Canonical Schemas (20)
1. `repository-v1.json` — Repository identity, acquisition mode, default branch, remote/local origin digest.
2. `revision-v1.json` — Exact commit SHA, parents, author/committer timestamps, tags, refs, merge flag.
3. `defect-v1.json` — Defect investigation identity, title, status, epistemic classification, linked IDs.
4. `issue-evidence-v1.json` — Issue/PR/commit/release/revert documentary record with distinct timestamps.
5. `fix-association-v1.json` — Links defect ↔ candidate fix commit(s) with classification & rationale.
6. `regression-test-v1.json` — Test identity, framework, source revision, file path, symbol, assertions.
7. `introduction-candidate-v1.json` — Candidate introducing commit, SZZ variant, blame evidence, caveats.
8. `reconstruction-v1.json` — Immutable reconstructed test artifact, dependency closure, missing deps, digest.
9. `transplantation-plan-v1.json` — Source test/rev → target rev, mode, static compatibility prediction.
10. `adaptation-v1.json` — Deterministic mechanical or approved assisted diff, original vs. adapted IDs.
11. `experiment-plan-v1.json` — Immutable execution plan with SHA-256 `plan_digest`, limits, image, policy.
12. `experiment-approval-v1.json` — Human approval record bound strictly to `plan_digest`.
13. `experiment-result-v1.json` — Structured outcome classification, exit code, signature match, raw log ref.
14. `detectability-observation-v1.json` — Cell-level observation tying test, target revision, result, evidence.
15. `transition-v1.json` — Localized transition classification (`EXACT_ADJACENT_OBSERVED_TRANSITION`, etc.).
16. `lifecycle-event-v1.json` — Independent lifecycle event with source/publication/observation/acquisition dates.
17. `detection-metric-v1.json` — Metric value, formula, numerator/denominator, endpoints, uncertainty notes.
18. `finding-v1.json` — Substantive finding with epistemic category and supporting evidence IDs.
19. `evidence-v1.json` — Immutable evidence item with stable ID, content digest, storage ref, redaction info.
20. `investigation-v1.json` — Complete portable investigation bundle referencing all linked records.

## Invariants
- Deterministic canonical JSON serialization (`sort_keys=True`, UTF-8, compact separators) for hashing.
- All timestamps in ISO-8601 UTC (`YYYY-MM-DDTHH:MM:SSZ`).
- Cross-runtime validation fixtures verified in both Python and TypeScript CI jobs.
