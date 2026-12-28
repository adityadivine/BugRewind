# Defect & Fix Association Algorithm

## Classifications
- `DOCUMENTED_FIX`: Explicit structured link (e.g., `Fixes #123`, `Closes #45`, PR closing metadata).
- `STRONGLY_ASSOCIATED_FIX`: Multiple corroborating signals (issue ref + matching modified production files + regression test change + revert/patch consistency).
- `CANDIDATE_FIX`: Partial signals (e.g., "fix" keyword + relevant files) requiring review.
- `UNRELATED_CHANGE`: Formatting, docs, unrelated refactor, or false-positive "fix" wording.
- `UNKNOWN`: Insufficient evidence.

## Rules
- Never assume one-issue-to-one-commit: support multiple fixes, partial fixes, reverts, and follow-ups.
- Preserve original source metadata, URLs, timestamps, and digests for every link.
- Record all scoring signals explicitly so researchers can audit why a link was classified.
