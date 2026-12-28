# Contributing to BugRewind

Thank you for contributing to **BugRewind** (*Rewind history. Rediscover bugs. Rethink detection.*).

## Workflow
1. Branch from `main` using `<type>/m<NN>-<short-description>` (or `<type>/<short-description>`).
2. Follow [Conventional Commits](https://www.conventionalcommits.org/).
3. Run verification locally before opening a pull request:
   - Engine: `cd engine && uv run ruff check . && uv run pytest`
   - Frontend: `cd apps/web && npm run lint && npm run typecheck && npm test && npm run build`
4. Open a pull request targeting `main` using the PR template.

## Scientific & Security Standards
- Preserve epistemic honesty: never label heuristics as verified historical facts.
- Never execute untrusted repository code outside isolated containers with explicit plan approval.
- Never introduce mandatory paid APIs or cloud services.
