# Execution Isolation Policy

## Mandatory Controls
When executing untrusted historical repository code or transplanted regression tests:
1. **Runtime**: Docker or verified Podman.
2. **Fail-closed**: If no supported container runtime is available or healthy, **abort and report `INFRASTRUCTURE_FAILURE` / `ISOLATION_UNAVAILABLE`**. Never silently execute on the host.
3. **Privilege reduction**: `--user` non-root, `--cap-drop=ALL`, `--security-opt=no-new-privileges`, never `--privileged`, never mount `/var/run/docker.sock`.
4. **Network**: `--network=none` by default.
5. **Resource limits**: `--cpus`, `--memory`, `--pids-limit`, execution timeout, stdout/stderr byte cap, artifact size quota.
6. **Filesystem**: Disposable temp workspace, read-only mounts where possible, automatic cleanup after run or cancellation.
7. **Credentials**: Zero host credentials, SSH agents, or `.env` files mounted.

## Project-Owned Synthetic Fixtures
CI tests exercising BugRewind's own synthetic fixtures (generated in-memory/temp by our test suite with zero untrusted external code) use a separately documented narrow test harness. Any external repository execution strictly enforces container isolation.
