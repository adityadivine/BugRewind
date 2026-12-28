# BugRewind Progress Checkpoint

- **Current Milestone**: M15 — Storage and canonical contracts
- **Branch**: `feat/m15-storage-contracts`
- **Base `main` Commit**: `04c22e9` (M14 squash commit)
- **PR Number**: Pending
- **CI Status**: Pending PR
- **Known Blockers**: None.

## Completed Work
- **M00–M14**: Full deterministic software archaeology core engine (Git history, defect mining, fix & test association, SZZ analysis, reconstruction & compatibility, fail-closed container isolation, transplantation, detectability matrix, transition localization, lifecycle graph with hindsight cutoff, detection debt, historical suite comparison, cross-repository research).
- **M15**: All 20 canonical `*-v1.json` schemas in `packages/contracts/schemas/`, SQLite store with WAL/FK/migrations, content-addressed deduplicated artifact blob store, and safe bounded investigation import validation.

## Exact Next Action
Commit/push M15, open PR, verify exact-head CI, squash merge, and start M16 (`feat/m16-local-api`).
