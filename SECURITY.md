# Security Policy

## Reporting a Vulnerability
Report security issues privately to Aditya Raj (`aditya.swe.work@gmail.com`) rather than opening a public issue.

## Scope
BugRewind analyzes potentially untrusted Git repositories and regression tests. Critical security boundaries include:
- Container isolation and fail-closed execution policy
- Immutable experiment plan digests and explicit human approval
- Read-only protection of investigated repositories
- Loopback-only local API authentication and origin/host validation
- Protection against path traversal, command injection, prompt injection, XSS, and CSV injection

See [THREAT_MODEL.md](docs/security/THREAT_MODEL.md) and [EXECUTION_ISOLATION.md](docs/security/EXECUTION_ISOLATION.md).
