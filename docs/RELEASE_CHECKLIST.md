# Release Checklist

- [ ] All milestones M00–M27 complete and squash merged into `main`.
- [ ] All critical and high severity audit findings remediated.
- [ ] Clean install works (`uv sync` and `pnpm install --frozen-lockfile`).
- [ ] All Python lint, typecheck, unit, integration, security, and contract tests pass.
- [ ] All Frontend lint, typecheck, unit, build, and Playwright tests pass.
- [ ] GitHub Pages static deployment serves cleanly with valid base paths.
- [ ] Core deterministic workflows operate without AI or paid APIs.
- [ ] Container isolation fails closed when Docker/Podman is unavailable.
- [ ] Unapproved and mutated experiment plans are rejected.
- [ ] `README.md`, `CHANGELOG.md`, `SECURITY.md`, `THIRD_PARTY_NOTICES.md`, and `PROGRESS.md` accurate.
- [ ] Final CI green on exact `main` head.
