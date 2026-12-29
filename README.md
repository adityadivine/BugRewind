# BugRewind

> Rewind history. Rediscover bugs. Rethink detection.

An open-source software archaeology and retrospective defect detection laboratory that investigates how much earlier historical software bugs could have been detected.

BugRewind combines Git history analysis, regression test transplantation, controlled experiments, and local AI to reconstruct defect lifecycles and uncover missed detection opportunities.

[![Watch the BugRewind trailer. A detective confronts a bug holding a “Definitely not a bug” sign.](docs/media/bugrewind.png)](https://raw.githubusercontent.com/adityadivine/BugRewind/main/docs/media/bugrewind.mp4)

**[Watch the 30-second trailer](https://raw.githubusercontent.com/adityadivine/BugRewind/main/docs/media/bugrewind.mp4)** · [Captions](promo/Silent.srt) · [Animation source](promo/README.md)

## The Problem

Software bugs can remain undetected for days, months, or even years.

When developers eventually discover and fix a bug, they often introduce a regression test to prevent it from returning.

But what if that regression test had existed earlier?

- Could the bug have been detected months before it was reported?
- How many software releases contained the defect?
- When did the defective behaviour first become observable?
- Could the existing historical test suite have detected it?
- What prevented earlier detection?

Traditional debugging tools investigate why a bug exists.

BugRewind investigates how much earlier it could have been discovered.

## What is BugRewind?

BugRewind reconstructs historical defect lifecycles using Git commits, issue reports, pull requests, regression tests, and reproducible experiments.

By transplanting later regression tests into earlier software revisions, BugRewind investigates historical detection opportunities and measures the observable gap between defect introduction, detectability, discovery, reporting, and repair.

Its objective is to transform historical software defects into reproducible software engineering research.

## Planned Features

| Feature | Description |
|---|---|
| Bug Archaeology | Reconstruct historical defect lifecycles from repository history. |
| Regression Test Discovery | Identify tests introduced alongside or after bug fixes. |
| Historical Test Transplantation | Execute later regression tests against earlier software revisions. |
| Detectability Analysis | Identify the earliest experimentally observed detection opportunity. |
| Bug Introduction Analysis | Investigate candidate bug-introducing commits. |
| Detection Opportunity Timeline | Visualize missed historical detection opportunities. |
| Bug Exposure Analysis | Investigate affected historical revisions and releases. |
| Retrospective Bisect | Localize historical behavioural transitions through controlled experiments. |
| Detectability Matrix | Compare regression test outcomes across software revisions. |
| Detection Debt Observatory | Measure gaps between demonstrated detectability and documented reporting. |
| Regression Test Delay | Investigate delays between bug resolution and regression test introduction. |
| Historical Test Suite Comparison | Investigate whether historical tests detected the same defective behaviour. |
| Compatibility Analysis | Identify historical API, dependency, fixture, and framework incompatibilities. |
| Isolated Execution | Execute historical code within controlled container environments. |
| Cross-Repository Research | Compare historical defect detection patterns across repositories. |
| Local AI Assistant | Investigate historical defects using evidence-grounded AI. |
| Hybrid RAG | Retrieve historical source code, issues, commits, tests, and experimental evidence. |
| Agentic Investigations | Conduct bounded research workflows using LangGraph. |
| Reproducible Reports | Export findings with historical provenance and experimental evidence. |

## The Bug Lifecycle

```text
Candidate bug introduction
            |
            v
Earliest observed detectability
            |
            v
Bug discovery
            |
            v
Bug report
            |
            v
Bug resolution
            |
            v
Regression test introduction
```

These events do not necessarily occur in this order. Some may coincide, remain undocumented, or be impossible to establish precisely.

BugRewind preserves these uncertainties rather than inventing missing historical information.

## Historical Detection Opportunity

Consider the following synthetic investigation.

| Event | Date |
|---|---|
| Candidate bug introduction | January 10 |
| Earliest experimentally observed detection | January 15 |
| First documented bug report | June 20 |
| Bug fixed | June 25 |
| Regression test introduced | June 25 |

A regression test introduced in June successfully exposes the defective behaviour in a historical revision from January.

This establishes a retrospective detection opportunity of approximately 156 days before the documented bug report.

However, it does not establish that developers could reasonably have anticipated or authored that exact regression test in January.

## Historical Detectability Matrix

The following synthetic example illustrates how regression tests could behave across historical software releases.

| Regression Test | v1.0 | v1.1 | v1.2 | v1.3 | v1.4 |
|---|---|---|---|---|---|
| Authentication validation | Pass | Fail | Fail | Fail | Pass |
| Incorrect rounding | Pass | Pass | Fail | Fail | Pass |
| Cache invalidation | Incompatible | Fail | Fail | Pass | Pass |
| Session expiration | Untested | Pass | Fail | Pass | Pass |
| Memory cleanup | Pass | Pass | Untested | Fail | Pass |

Each verified observation will reference an exact software revision, regression test artifact, execution environment, and experimental protocol.

Untested revisions must never be presented as verified outcomes.

## Detection Debt

BugRewind explores detection debt as a research metric describing the observed gap between demonstrated retrospective detectability and documented defect discovery or reporting.

Potential measurements include:

- Retrospective detection opportunity duration.
- Documented defect exposure duration.
- Time between reporting and repair.
- Time between repair and regression test introduction.
- Number of affected sampled releases.
- Historical regression test compatibility.
- Earliest observed failing revision.
- Latest observed passing revision.
- Unresolved defect introduction intervals.
- Historical test suite detection gaps.

These measurements describe historical observations rather than assigning blame to developers or maintainers.

## Research Questions

- How long do historical software defects remain undetected?
- Could later regression tests have exposed defects in earlier revisions?
- Which historical releases contained experimentally observable defective behaviour?
- What prevented regression tests from executing against older software versions?
- How frequently are regression tests introduced alongside bug fixes?
- Can historical testing blind spots be identified retrospectively?
- Which defects were experimentally detectable before their documented discovery?
- How do defect detection patterns differ across repositories?
- What can historical bugs teach us about improving future testing strategies?

## How BugRewind Differs

| Tool Category | Primary Question |
|---|---|
| Issue Trackers | Which bugs have been reported? |
| Debuggers | Why does this bug occur? |
| Git Bisect | Which revision introduced an observable behavioural change? |
| Regression Testing | Does previously defective behaviour occur today? |
| Code Coverage | Which code is exercised by existing tests? |
| Mutation Testing | Can existing tests detect selected artificial mutations? |
| Repository Mining | How has a software repository evolved? |
| BugRewind | How much earlier could a historical defect have been detected, and what experimental evidence supports that conclusion? |

BugRewind aims to combine historical repository analysis, retrospective regression testing, and defect lifecycle research into a unified investigation platform.

## Planned Architecture

```text
                  React Workbench
                         |
                    Local API
                         |
              Investigation Engine
                         |
        +----------------+----------------+
        |                |                |
    Git History      Defect Mining    Test Discovery
        |                |                |
        +----------------+----------------+
                         |
              Historical Reconstruction
                         |
                Compatibility Analysis
                         |
                 Isolated Execution
                         |
                Detectability Analysis
                         |
                Evidence and Storage
                         |
        +----------------+----------------+
        |                                 |
  Research Reports                 Optional Local AI
                                          |
                                  Hybrid RAG Retrieval
                                          |
                                  LangChain + LangGraph
                                          |
                                        Ollama
```

The deterministic investigation engine will remain fully usable without AI.

## Planned Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Core Engine | Python, Git, Tree-sitter, Pydantic |
| Repository Mining | Git CLI, GitHub API, PyDriller where appropriate |
| Local API | FastAPI, Server-Sent Events |
| Storage | SQLite, IndexedDB |
| Execution Isolation | Docker, Podman |
| Historical Analysis | Syntax-aware parsing, Git graph traversal, retrospective test execution |
| AI Orchestration | LangChain, LangGraph |
| Local Inference | Ollama |
| Semantic Retrieval | Sentence Transformers, FAISS |
| Keyword Retrieval | SQLite FTS5 |
| Testing | pytest, Vitest, Playwright |
| CI/CD | GitHub Actions |
| Deployment | GitHub Pages |

## Local AI and Agentic Investigations

BugRewind will optionally provide a local AI research assistant capable of:

- Explaining historical defect lifecycles.
- Investigating bug introduction candidates.
- Analyzing regression test evolution.
- Explaining historical execution failures.
- Interpreting detectability matrices.
- Investigating historical testing blind spots.
- Suggesting additional controlled experiments.
- Comparing defect detection patterns.
- Generating evidence-backed research reports.

AI responses will be grounded in indexed repository evidence, historical artifacts, and verified experimental observations.

LangChain will provide retrieval and structured reasoning workflows, while LangGraph will orchestrate bounded investigations with persistent state and explicit approval boundaries.

Local inference through Ollama will eliminate the requirement for paid AI APIs.

## Engineering Principles

- Evidence before conclusions.
- Reproducibility before speculation.
- Experimental observations before retrospective claims.
- Deterministic analysis before AI interpretation.
- Explicit distinction between discovery and reporting.
- Explicit distinction between introduction and detectability.
- Preservation of original regression test assertions.
- Conservative historical inference.
- No fabricated historical events.
- No fabricated execution results.
- Isolated execution of untrusted code.
- Local-first architecture.
- No mandatory paid APIs or recurring infrastructure costs.

## Development Roadmap

- [x] Prior-art research and architecture (`M00`, PR #1)
- [x] Monorepo and engineering foundation (`M01`, PR #2)
- [x] Repository history acquisition (`M02`, PR #3)
- [x] Bug report and fix commit association (`M03`, PR #4)
- [x] Regression test discovery (`M04`, PR #5)
- [x] Bug introduction candidate analysis (`M05`, PR #6)
- [x] Historical test reconstruction & compatibility analysis (`M06`, PR #7)
- [x] Isolated execution engine (`M07`, PR #8)
- [x] Retrospective test transplantation (`M08`, PR #9)
- [x] Historical detectability matrix (`M09`, PR #10)
- [x] Behavioural transition localization (`M10`, PR #11)
- [x] Bug lifecycle reconstruction (`M11`, PR #12)
- [x] Detection debt analysis (`M12`, PR #13)
- [x] Historical test suite comparison (`M13`, PR #14)
- [x] Cross-repository research (`M14`, PR #15)
- [x] Evidence, SQLite storage & 20 canonical contracts (`M15`, PR #16)
- [x] Local API and job management (`M16`, PR #17)
- [x] Interactive frontend workbench (`M17`–`M18`, PR #18 & #21)
- [x] Local AI diagnostics & SQLite FTS5 RAG (`M19`–`M20`, PR #19) — FAISS semantic index optional/pending
- [x] LangChain integration (`M21`, PR #22)
- [x] LangGraph investigation engine (`M22`, PR #22)
- [x] AI frontend workspace (`M23`, PR #23)
- [x] Synthetic research evaluation harness (`M24`, PR #24) — real-repo evaluation pending
- [x] GitHub Pages workflow & production hardening (`M25`)
- [x] Comprehensive independent audit snapshot (`M26`, PR #20)
- [x] Real-repository read-only benchmark (`M30`, PR #29), optional hybrid RRF/embeddings (`M28`, PR #27), live Docker isolation CI (`M29`, PR #28), and live GitHub Pages browser verification (`M31`)

## Development Workflow

BugRewind follows milestone-driven development.

Each milestone will have:

- A dedicated feature branch.
- Conventional Commits.
- Explicit acceptance criteria.
- Automated tests.
- Updated technical documentation.
- A descriptive pull request.
- CI verification.
- A single squash commit on the main branch.

Direct development pushes to main are prohibited.

Milestone pull requests may be automatically squash merged after all required checks and acceptance criteria are satisfied.

Development progress will be maintained in `PROGRESS.md`.

## Security

Historical source code, regression tests, repository metadata, and external artifacts are treated as untrusted inputs.

BugRewind is designed to use explicitly approved, resource-constrained execution environments rather than executing external repository code directly on the host.

Security requirements include:

- Disposable execution environments.
- Restricted network access.
- CPU and memory limits.
- Execution timeouts.
- Credential isolation.
- Explicit experiment approval.
- Immutable experiment plans.
- Safe artifact handling.
- Protection against prompt injection.

Investigated repositories must remain unchanged.

AI components cannot independently authorize experiments or execute arbitrary repository code.

## Reproducibility

Every experimental finding should preserve:

- Repository identity.
- Exact Git revisions.
- Regression test source.
- Test transplantation details.
- Adaptation history.
- Execution environment.
- Experiment configuration.
- Raw execution results.
- Evidence references.
- Known limitations.

Investigations will support portable artifact export and import, allowing researchers and developers to inspect and reproduce findings independently.

## Limitations

Retrospective detection does not establish that a defect was reasonably foreseeable.

A failing historical regression test does not automatically establish the exact bug introduction commit.

Missing historical dependencies, incompatible APIs, incomplete issue histories, unavailable environments, and undocumented discovery dates may limit investigations.

BugRewind aims to expose these limitations transparently rather than hide uncertainty behind unsupported conclusions.

## Project Status

Currently in the initial research and development phase.

The capabilities described in this README represent the intended product scope rather than completed functionality.

Prior-art research will establish the project's differentiation from existing software engineering research, defect datasets, bug localization techniques, and historical regression testing tools.

Project documentation will include:

| Document | Purpose |
|---|---|
| `AGENTS.md` | Engineering and autonomous development instructions |
| `PLAN.md` | Architecture, milestones, and acceptance criteria |
| `PROGRESS.md` | Implementation progress and development checkpoints |
| `RESEARCH.md` | Prior-art research and product differentiation |
| `SECURITY.md` | Security policies and vulnerability reporting |
| `CONTRIBUTING.md` | Contribution guidelines |
| `CHANGELOG.md` | Project evolution and release history |

## License

Planned release under the MIT License.

## Author

Aditya Raj

[GitHub](https://github.com/adityadivine) · [Email](mailto:aditya.swe.work@gmail.com)

---

The most interesting question about a fixed bug might be how much earlier it could have been found.
