# Detection Debt Metrics

BugRewind computes carefully scoped, reproducible measurements—**not** a single universal developer-ranking score.

## Core Quantities
1. **Observed Retrospective Opportunity Interval**: `timestamp(earliest_documented_report) - timestamp(earliest_qualifying_observed_revision)`. Computed only when both endpoints exist and are semantically valid. Does not prove historical foreseeability.
2. **Report-to-Repair Interval**: `timestamp(repair_commit) - timestamp(earliest_documented_report)`.
3. **Repair-to-Test Interval**: `timestamp(regression_test_intro) - timestamp(repair_commit)`. Negative values allowed when tests predate repair.
4. **Observed Affected Release Count**: Count of *sampled* releases with qualifying defect-specific failures (never extrapolated).
5. **Historical Compatibility Coverage**: `executable_revisions / selected_revisions` (always reporting denominator).
6. **Unknown Discovery Interval**: Explicitly preserved when actual discovery date cannot be established.

Never rank or shame individual developers. Always attach formula, denominator, endpoints, and uncertainty caveats.
