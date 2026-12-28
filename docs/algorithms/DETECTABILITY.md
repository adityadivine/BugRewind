# Historical Detectability Matrix & Signature Matching

## Execution Outcome Classes
`PASS`, `ASSERTION_FAILURE`, `COLLECTION_FAILURE`, `IMPORT_FAILURE`, `FIXTURE_FAILURE`, `SETUP_FAILURE`, `TEARDOWN_FAILURE`, `MISSING_API`, `DEPENDENCY_FAILURE`, `FRAMEWORK_FAILURE`, `TIMEOUT`, `RESOURCE_LIMIT`, `INFRASTRUCTURE_FAILURE`, `SKIPPED`, `EXPECTED_FAILURE`, `UNEXPECTED_PASS`, `FLAKY`, `CANCELLED`, `NOT_EXECUTED`, `UNKNOWN`.

## Failure Signature Matching
A nonzero exit code is **never** automatically classified as a defect detection. Compare:
- Assertion identity / expected vs. actual values
- Exception type
- Relevant stack frame / file+symbol
- Test identity and baseline affected-revision signature

## Matrix Rules
- Rows: regression tests or defect investigations. Columns: sampled historical revisions / releases.
- Every populated cell links to real execution evidence (`experiment_result_id` + `evidence_ids`).
- Untested cells stay explicitly `NOT_EXECUTED` / `UNKNOWN` — **never interpolated**.
- Distinguish `MATCHING_REGRESSION_FAILURE` from `OTHER_ASSERTION_FAILURE` and incompatibility states.
