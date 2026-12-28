# AGENTS.md — BugRewind Engineering & Autonomous Development Guide

## Mission
Build **BugRewind** (*Rewind history. Rediscover bugs. Rethink detection.*): a production-quality, open-source, local-first software archaeology and retrospective defect detection laboratory.

- Repository: `https://github.com/adityadivine/BugRewind`
- Author: Aditya Raj (`aditya.swe.work@gmail.com`)
- License: MIT
- Zero mandatory recurring infrastructure costs (no paid LLM/embedding/cloud APIs).

## Architecture Overview
Monorepo layout:
- `engine/` — Python 3.12+/3.13 package (`bugrewind`), managed with `uv`, Pydantic v2, Typer CLI, SQLite, FastAPI local API, optional Ollama/LangChain/LangGraph/FAISS/Sentence-Transformers.
- `apps/web/` — React + TypeScript + Vite + Vitest + Playwright frontend (Static GitHub Pages mode + Connected Local Engine mode).
- `packages/contracts/` — Versioned JSON Schemas (`*-v1.json`), examples, and TypeScript types shared across Python and TS.
- `fixtures/` — Deterministic synthetic Git histories, defect lifecycles, regression tests, transplantation & adversarial security fixtures.
- `benchmarks/` — Reproducible evaluation harnesses (separate synthetic vs. real repository metrics).
- `docs/` — Architecture, algorithms, contracts, experiments, security, AI, and independent audit reports.

## Mandatory Git Workflow
1. **Never push directly to `main`.** Every milestone lives on its own branch: `<type>/m<NN>-<short-description>`.
2. **Conventional Commits**: `<type>(<scope>): <imperative description>`.
3. **One PR per milestone** targeting `main` with structured sections: Summary, Implementation, Acceptance Criteria, Verification, Security, Architecture, Screenshots, Limitations, Next Milestone.
4. **CI Gate**: Required checks must pass on the exact latest PR head before merging.
5. **Squash Merge**: Exactly one squash commit per milestone on `main` with a meaningful title and body. Delete merged branch when safe, sync `main`, immediately proceed to the next milestone.
6. The maintainer explicitly authorizes branch creation, commits, pushes, PR creation, CI fixes, and squash merging for BugRewind development.

## Scientific Validity & Epistemic Rules
- Distinguish **defect introduction**, **candidate introducing commit**, **retrospective detectability**, **historical knowledge availability**, **discovery**, **reporting**, **repair**, and **regression test introduction**.
- Never present retrospective detectability as proof of historical foreseeability.
- Never label a nonzero exit status as a confirmed defect without matching failure-signature analysis.
- Never interpolate untested matrix cells.
- Never invent missing discovery dates or fabricate benchmark/test results.
- Never leak future evidence into historical knowledge-availability queries.
- Never rank or shame individual developers.
- Use explicit epistemic categories: `OBSERVED`, `DOCUMENTED`, `DETERMINISTIC_FINDING`, `EXPERIMENTAL_FINDING`, `STATIC_INFERENCE`, `HEURISTIC_ASSOCIATION`, `AI_INTERPRETATION`, `HYPOTHESIS`, `UNKNOWN`, `INCONCLUSIVE`.

## Security Invariants
- Treat external Git repos, tests, build scripts, and artifacts as untrusted.
- Never alter investigated repositories; always use separate controlled workspaces.
- Use explicit subprocess argument arrays (`shell=False`), never shell interpolation.
- Disable unsafe Git hooks, filters, and credential helpers when inspecting repos.
- Execute untrusted code only in isolated Docker/Podman containers with non-root user, dropped capabilities, no network by default, resource limits, and timeouts. Fail closed when isolation is unavailable—never silently fall back to host execution.
- Require explicit user approval of an immutable, digest-verified experiment plan before executing untrusted tests. AI cannot grant approval.
- Local API binds strictly to loopback (`127.0.0.1`), uses ephemeral auth tokens, validates Origin/Host, and exposes no arbitrary shell endpoints.
- Never commit secrets, credentials, or large downloaded model weights.

## Coding & Testing Conventions
- Python: Ruff lint/format, strict typing where practical, pytest unit/integration/security tests, Pydantic v2 contracts.
- TypeScript: strict mode, ESLint/typecheck, Vitest + React Testing Library, Playwright for browser verification.
- Deterministic core must work completely without AI or network access.

## Definition of Done
A milestone is done only when:
1. Specified functionality exists and real production paths work.
2. Automated tests verify relevant behaviour (no superficial existence tests).
3. Local lint, typecheck, build, and tests pass.
4. Documentation and `PROGRESS.md` are updated.
5. Security boundaries remain intact.
6. Exact-head CI passes on the PR.
7. PR is squash merged into `main` and verified.
