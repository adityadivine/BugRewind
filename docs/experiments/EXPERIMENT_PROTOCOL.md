# Experiment Protocol

Every historical experiment executes under an immutable, digest-verified protocol.

## Immutable Experiment Plan Fields
- `plan_id`, `repository_id`, `test_id`
- `source_revision` (exact commit SHA), `target_revision` (exact commit SHA)
- `adaptation_mode` (`EXACT` / `MECHANICAL_ADAPTATION` / `ASSISTED_ADAPTATION`), `adaptation_digest`
- `command` (explicit argv array, no shell string)
- `container_image` (pinned digest or explicit tag)
- `environment` (minimal allowlist, no host credentials)
- `network_policy` (`none` by default)
- `filesystem_policy` (read-only target workspace + tmpfs/output mount)
- `resource_limits` (CPU, memory, pids, output quota)
- `timeout_seconds`
- `plan_digest` (SHA-256 of canonical JSON excluding `plan_digest`)

## Baseline & Repair Validation
Where feasible, run the reconstructed regression test against:
1. Known affected reference revision (expect matching regression failure).
2. Purported fixed revision (expect pass).
Record mismatches (still failing, flaky, incompatible) without forcing green validation.

## Approval Gate
- Changing any field invalidates `plan_digest` and requires fresh human approval.
- AI components cannot create or grant `experiment-approval-v1.json`.
