# Retrospective Transition Localization

## Strategies
- **Sequential scan** over ordered revisions or releases.
- **Release-level sampling** with bounded budgets.
- **Bounded binary search (`bisect`)**: allowed only when monotonic assumption is explicitly declared and justified.
- **Targeted interval refinement** around observed transitions.

## Classifications
- `EXACT_ADJACENT_OBSERVED_TRANSITION`
- `CANDIDATE_TRANSITION_INTERVAL`
- `EARLIEST_OBSERVED_FAILURE`
- `LATEST_OBSERVED_PASS`
- `MULTIPLE_TRANSITIONS_OBSERVED`
- `NONMONOTONIC`
- `INCONCLUSIVE`

## Nonmonotonic Handling
Defects may appear, disappear, reappear, be partially fixed, or be masked by dependency changes. If a sequence exhibits pass→fail→pass→fail (or conflicting observations), classify as `NONMONOTONIC` / `MULTIPLE_TRANSITIONS_OBSERVED` and refuse to emit a single first-bad commit from an invalid bisect.
