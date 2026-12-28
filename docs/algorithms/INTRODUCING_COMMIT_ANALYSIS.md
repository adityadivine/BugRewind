# Introducing Commit Candidate Analysis

## Approach
Conservative SZZ-style analysis combining:
1. Deleted/modified line extraction from candidate fix commits (excluding comments, blank lines, and pure whitespace).
2. Rename-aware `git blame` (`-C -M`) on the parent revision of the fix.
3. Refactoring/reformatting/move filtering heuristics (flagging suspected pure reformatting or code relocation as lower-confidence caveats).
4. Optional cross-check against retrospective detectability intervals when experiments exist.

## Explicit Limitations & Rules
- A blamed commit is ALWAYS a **candidate** (`HEURISTIC_ASSOCIATION` / `STATIC_INFERENCE`), never a verified root cause.
- Do not assign fabricated probabilities.
- Explicitly account for missing-code bugs, multi-commit interactions, partial fixes, reverts, merge commits, configuration changes, and dependency changes.
- Keep candidate introduction separate from earliest observed detectability.
