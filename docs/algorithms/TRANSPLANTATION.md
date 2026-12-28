# Test Reconstruction & Transplantation Algorithm

## Reconstruction
Recover immutable test artifact from exact source revision:
- Original test file(s), imports, fixtures, helpers, setup/teardown, parameterized inputs, snapshots, framework config.
- Record SHA-256 content digests, dependency closure, missing dependencies, licensing, and reconstruction limitations.

## Transplantation Modes
1. **Exact (`EXACT`)**: Transplant without altering behavioural assertions or test logic.
2. **Mechanical Adaptation (`MECHANICAL_ADAPTATION`)**: Apply deterministic, reversible mappings (import-path changes, known symbol renames). Record every diff line.
3. **Assisted Adaptation (`ASSISTED_ADAPTATION`)**: Proposed by human or local AI; requires explicit diff preview and human approval before execution.

## Integrity Rules
- Never silently modify expected results or weaken assertions.
- Never present an adapted experiment as exact transplantation.
- Preserve original and adapted test identities separately.
