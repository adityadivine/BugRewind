# Scientific Validity Report (M28 Audit)

- **`F-02` (HIGH — OPEN → M29)**: Returning `PASS` for `exit_code == 0` when output reports `collected 0 items` or `no tests ran` creates a false-pass hazard. Must return `COLLECTION_FAILURE` or `SKIPPED`.
- **`F-03` (HIGH — OPEN → M29)**: A bare `#N` mention (such as GitHub squash PR title suffixes `(#12)`) does not indicate a defect repair; `classify_fix_commit` must require a fix keyword or closing directive before classifying `CANDIDATE_FIX`.
- **Verified Intact Scientific Invariants**:
  - Untested detectability matrix cells remain `UNTESTED` (never interpolated).
  - Non-matching assertion failures remain `OTHER_ASSERTION_FAILURE`.
  - Nonmonotonic sequences refuse binary search without explicit `monotonic_assumed=True`.
  - Missing `discovery_timestamp` remains `None` / `UNKNOWN`.
  - `events_available_at()` and `EvidenceIndex.search()` / `HybridRetriever.search()` enforce `cutoff_timestamp` strictly.
  - Real-repo benchmark (`benchmarks/results/bugrewind-self-eval.json`) is strictly separated from `SYNTHETIC_FIXTURE_ONLY`.
