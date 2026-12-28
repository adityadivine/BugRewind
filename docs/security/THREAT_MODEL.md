# Security Threat Model

## Assets & Trust Boundaries
- **Trusted**: User's host OS, original investigated repository working tree, host credentials, BugRewind SQLite database, approval records.
- **Untrusted**: External Git repositories, commit messages, issues/PRs, historical build/test scripts, dependencies, Git hooks/filters/submodules, imported investigation bundles, AI model outputs.

## Key Threats & Mitigations
| Threat | Mitigation |
|---|---|
| Malicious Git hooks / filters / config | Disable hooks (`core.hooksPath=/dev/null`), avoid credential helpers, explicit argv arrays (`shell=False`), inspect repos in isolated workspaces. |
| Malicious test code / build scripts | Execute only inside Docker/Podman container (non-root, dropped caps, no Docker socket, no network, CPU/mem/pid/timeout limits). Fail closed if unavailable. |
| Path traversal / symlinks | Canonicalize and verify all paths stay within controlled root; reject `..` and escaping symlinks. |
| Unapproved or mutated execution | SHA-256 `plan_digest` verified immediately before execution; AI blocked from approval. |
| Local API hijacking / DNS rebinding | Bind strictly to `127.0.0.1`, ephemeral bearer token, Origin/Host header validation, no shell endpoints. |
| Prompt / indirect prompt injection | Enforce permissions in deterministic code, not prompts; validate citations and scope. |
| Secret leakage / CSV / XSS injection | Secret redaction on ingestion/export; escape CSV formula prefixes; sanitize HTML reports; React safe rendering. |
| Corrupted / malicious import bundles | Strict schema + size limits + reference integrity checks before persistence. |

## Residual Risks
Container escape vulnerabilities remain a theoretical residual risk of OS-level containerization; users analyzing hostile code should run BugRewind inside a disposable VM.
