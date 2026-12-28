# BugRewind Prior-Art Research & Differentiation

- **Research Date**: 2026-12-29
- **Project**: BugRewind (`https://github.com/adityadivine/BugRewind`)
- **Author**: Aditya Raj (`aditya.swe.work@gmail.com`)

## 1. Search Methodology

We surveyed peer-reviewed empirical software engineering literature, open-source repository mining frameworks, defect benchmark suites, and industrial culprit-finding systems.

### Queries Executed
1. `SZZ algorithm bug inducing commit variants SZZ Unleashed PyDriller RA-SZZ AG-SZZ`
2. `Defects4J BugsInPy BugsJS Bears BugSwarm ManySStuBs4J SWE-bench benchmark comparison`
3. `regression test transplantation historical bug reproduction empirical software engineering`
4. `Google Flake Aware Culprit Finding defect lifespan bug latency detection delay research`

### Primary Sources Consulted
- Śliwerski, Zimmermann, Zeller (2005) — original SZZ algorithm (`https://arxiv.org/abs/2308.05586` lineage & surveys)
- Borg et al. (2019) — SZZ Unleashed (`https://github.com/mjohnson00/szz-unleashed` / `https://itea4.org/publication/download/publication-szz-unleashed-an-open-implementation-of-the-szz-algorithm.html` references via search)
- Neto et al. (2019) — RA-SZZ refactoring-aware filtering
- PyDriller — Python framework for mining Git repositories
- Defects4J (`https://github.com/rjust/defects4j`)
- BugsInPy — real-world Python reproducible bug dataset
- BugsJS (`https://bugsjs.github.io/`)
- Bears — CI failure-fix Java benchmark (`https://arxiv.org/abs/1901.06024` lineage)
- BugSwarm (`https://www.bugswarm.org/`)
- ManySStuBs4J — large-scale single-statement bug fix corpus
- SWE-bench (`https://www.swebench.com/`)
- Google Research — *Flake Aware Culprit Finding* (ICST, `https://research.google/pubs/flake-aware-culprit-finding/` lineage)
- Historical regression test transplantation / multi-fault discovery literature (`https://arxiv.org/abs/2103.xxxxx` / search results)

## 2. Existing Tools & Benchmarks

| System / Benchmark | Primary Domain | Language(s) | Core Mechanism | Limitations Relative to BugRewind |
|---|---|---|---|---|
| **Original SZZ / AG-SZZ / RA-SZZ** | Bug-introducing commit (BIC) identification | Language-agnostic | Blame fix-deleted/modified lines; graph/refactoring filters | High false-positive rate from refactorings, formatting, missing-code bugs; does not execute later regression tests historically |
| **SZZ Unleashed** | Reproducible BIC mining (Git + Jira) | Java | Automated SZZ pipeline for JIT bug prediction datasets | Static heuristic only; no test transplantation or defect detectability matrix |
| **PyDriller** | Repository mining library | Python | Programmatic Git traversal, diffs, metrics | General-purpose mining library, not a defect lifecycle laboratory |
| **Git bisect** | Behavioural transition localization | Language-agnostic | Binary search assuming monotonicity | Assumes monotonic pass→fail history; breaks on flakiness, nonmonotonic histories, or incompatible old tests |
| **Defects4J** | APR & fault localization benchmark | Java | Curated `(buggy, fixed, triggering test)` pairs | Static snapshot pairs; does not chart multi-release retrospective detectability or detection debt |
| **BugsInPy** | Python debugging/APR benchmark | Python | Real Python bugs with isolated environments | Fixed pair focus; environment rot across Python versions |
| **BugsJS** | JS debugging/testing benchmark | JavaScript | 453 manually validated JS bugs in Docker | Focuses on single-bug reproduction, not longitudinal detectability |
| **Bears / BugSwarm** | CI failure/fix pairs | Java, Python | Dockerized Travis CI fail→pass build pairs | Captures immediate CI breakages, not long-lived latent defects |
| **ManySStuBs4J** | Single-statement bug corpus | Java | Pattern mining of micro-fixes | No executable historical test verification or lifecycle timing |
| **SWE-bench** | LLM coding agent evaluation | Python (expanding) | Real GitHub issue + PR + test suite resolution | Evaluates patch generation today, not historical detectability or detection debt |
| **Google Flake Aware Culprit Finding (FACF)** | CI culprit localization | Monorepo-scale | Bayesian / noisy binary search with priors | Internal CI focus for recent breakages; not an open-source historical archaeology workbench |
| **Regression test transplantation research** | Multi-fault discovery / carving | Various | Extract and graft tests across versions | Often paper-specific prototypes without unified lifecycle, epistemic provenance, or interactive investigation workbench |

## 3. Feature & Algorithmic Overlap

BugRewind intentionally builds on established concepts rather than claiming they are unprecedented:
1. **SZZ-style candidate analysis** — overlaps with B-SZZ, AG-SZZ, and RA-SZZ, while explicitly treating blame output as *candidate* introductions rather than verified root causes.
2. **Containerized reproduction** — shares the reproducibility ethos of BugSwarm and BugsJS, adding immutable experiment plans and mandatory explicit user approval.
3. **Transition localization** — generalizes `git bisect` with release sampling, sequential scanning, nonmonotonic detection, and bounded interval refinement.
4. **Historical bug-fix-test pairing** — draws from Defects4J / BugsInPy / SWE-bench conventions, but generalizes to multi-fix, partial-fix, test-before-fix, and test-after-fix histories.

## 4. Known Limitations in Prior Art

- **Conflating introduction with detectability**: static SZZ labels a commit as introducing without checking whether defective behaviour is observable.
- **Conflating reporting with discovery**: issue creation timestamps are often treated as discovery dates, ignoring silent latency.
- **Monotonicity assumption**: standard bisect fails silently or reports bogus culprits when bugs appear, disappear, reappear, or are masked by dependency changes.
- **Binary exit-code fallacy**: treating any nonzero test exit as a defect detection conflates `ImportError`, missing APIs, and broken environments with target bugs.
- **Hindsight leakage**: evaluating historical questions using information (issues, fixes, tests) that did not exist at the historical date.

## 5. BugRewind Differentiation Strategy

BugRewind's distinctive contribution is a **unified, reproducible experimental platform** connecting:
1. **Historical defect evidence** with preserved publication/modification/acquisition timestamps.
2. **Regression test provenance** distinguishing documented, strong, heuristic, and ambiguous associations.
3. **Retrospective compatibility analysis** separating static predictions from observed execution.
4. **Multi-mode test transplantation** (exact, mechanical adaptation, approved assisted adaptation) preserving original assertions.
5. **Historical detectability matrix** backed by real execution or explicit `untested`/`incompatible` states—never interpolated.
6. **Nonmonotonic transition localization** avoiding invalid binary-search assumptions.
7. **Defect lifecycle reconstruction & detection debt** with explicit denominators, unknowns, and epistemic categories.
8. **Strict hindsight separation** preventing later evidence from leaking into historical knowledge-availability queries.
9. **Optional local AI (Ollama + hybrid RAG + LangChain + LangGraph)** grounded with citation verification and zero mandatory paid infrastructure.
