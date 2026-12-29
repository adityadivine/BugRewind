# BugRewind Benchmarks

Two strictly separated evaluation harnesses:
1. **`run_synthetic_eval.py`** — labeled `SYNTHETIC_FIXTURE_ONLY` (`real_repository_results: null`).
2. **`run_real_repo_eval.py`** — labeled `REAL_REPO_READ_ONLY_STATIC` (`untrusted_code_executed: false`). Performs read-only Git history scanning, evidence mining, fix classification, and conservative SZZ sampling against a real local repository without executing untrusted code.

## Run
```bash
uv run --project engine python benchmarks/run_synthetic_eval.py
uv run --project engine python benchmarks/run_real_repo_eval.py .
```

Recorded real-repo self-evaluation: `benchmarks/results/bugrewind-self-eval.json`.
