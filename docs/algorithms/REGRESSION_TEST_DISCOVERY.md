# Regression Test Discovery Algorithm

## Supported Frameworks
- **Python**: `pytest`, `unittest`
- **JavaScript / TypeScript**: `Jest`, `Vitest`, `Node.js test runner`

## Discovery Pipeline
1. Parse test files introduced or modified in candidate fix commits, PRs, and adjacent commits (supporting test-before-fix, same-commit, and test-after-fix).
2. Extract syntax-aware test units: function/method/describe/it names, parameterized cases, assertions, fixtures, helpers, snapshots.
3. Score association against the defect using: shared commit/PR, issue reference, referenced production symbols, file proximity, test name overlap, assertion diff structure, documentary evidence.

## Classifications
- `DOCUMENTED_REGRESSION_TEST`
- `STRONG_ASSOCIATION`
- `HEURISTIC_ASSOCIATION`
- `AMBIGUOUS_ASSOCIATION`
- `NO_CANDIDATE_FOUND`

Do not label all tests touched in a fix commit as regression tests.
