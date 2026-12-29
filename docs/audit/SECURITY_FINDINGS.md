# Security Findings (M28 Audit)

- **`F-01` (HIGH — OPEN → M29)**: Hardened Git subprocess runner should explicitly add `-c diff.external=`, `-c core.pager=cat`, and set `GIT_CONFIG_NOSYSTEM=1` to avoid inheriting unsafe host/system Git configuration.
- **`F-06` (MEDIUM — OPEN → M30)**: Add `bugrewind serve` strictly defaulting to `127.0.0.1` with ephemeral bearer token printout (never `0.0.0.0` by default).
- **Verified Intact Controls**:
  - `require_container_runtime()` fails closed (`IsolationUnavailableError`), zero host fallback.
  - `ExperimentApproval` schema rejects non-human approvers; `verify_approval()` checks recomputed `plan_digest`.
  - Loopback API enforces `Host` and `Origin` allowlists, constant-time bearer auth, and zero arbitrary shell endpoints.
  - Frontend CSV export neutralizes formula-injection prefixes and HTML report export escapes untrusted strings.
  - `redact_secrets()` strips common token patterns before FTS5/vector indexing.
