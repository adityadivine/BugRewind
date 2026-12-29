# BugRewind Progress Checkpoint

- **Current Milestone**: M31 — Live GitHub Pages Playwright verification & final release readiness
- **Branch**: `test/m31-playwright-pages-screenshots`
- **Base `main` Commit**: `3d78f88` (M30 squash commit)
- **Live Pages URL**: `https://adityadivine.github.io/BugRewind/` (verified live)
- **Known Blockers**: None.

## Completed Deferred Enhancements
- **M28 (`147e653`, PR #27)**: Hybrid FTS5 + vector RRF retrieval, explicit nonsemantic `HashEmbeddingProvider`, lazy `OptionalSentenceTransformerProvider` (`local_files_only=True`), dimension/model checks, strict temporal cutoff.
- **M29 (`73a167c`, PR #28)**: Dedicated `Live Docker Isolation` CI job executing real hardened `python:3.12-slim` containers (caught and fixed real Linux `tmp_path` non-root UID `65534` permission issue!).
- **M30 (`3d78f88`, PR #29)**: Read-only real-repository benchmark (`benchmarks/run_real_repo_eval.py`) executed on BugRewind's own 30-commit history (`benchmarks/results/bugrewind-self-eval.json`).
- **M31**: Live browser verification of `https://adityadivine.github.io/BugRewind/` across `1440x900`, `1280x720`, `768x1024`, and `390x844` (zero console errors, zero page overflow) + reproducible `scripts/verify_pages_playwright.mjs`.
