"""Regression test framework discovery and syntax-aware test unit extraction."""

from __future__ import annotations

import ast
import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from bugrewind.contracts import ContractModel, EpistemicCategory, content_digest

TestFramework = Literal["pytest", "unittest", "jest", "vitest", "node_test", "unknown"]
TestAssociationClass = Literal[
    "DOCUMENTED_REGRESSION_TEST",
    "STRONG_ASSOCIATION",
    "HEURISTIC_ASSOCIATION",
    "AMBIGUOUS_ASSOCIATION",
    "NO_CANDIDATE_FOUND",
]

_JS_TEST_RE = re.compile(
    r"\b(?:it|test)(?:\.(?:only|skip|each))?\s*\(\s*(['\"`])(?P<name>[^'\"`]+)\1",
)
_JS_ASSERT_RE = re.compile(r"\b(?:expect|assert)\s*(?:\(|\.)")


class DiscoveredTestUnit(BaseModel):
    """Syntax-aware test unit extracted from a source file."""

    model_config = ConfigDict(frozen=True)

    file_path: str
    symbol_name: str
    framework: TestFramework
    assertion_count: int
    line_start: int
    referenced_names: list[str] = Field(default_factory=list)


class RegressionTestRecord(ContractModel):
    """Canonical regression test record associated with a defect."""

    test_id: str
    repository_id: str
    defect_id: str
    source_revision: str
    file_path: str
    symbol_name: str
    framework: TestFramework
    association_class: TestAssociationClass
    epistemic_category: EpistemicCategory
    timing_relation: Literal["before_fix", "same_commit", "after_fix", "unknown"] = "same_commit"
    rationale: list[str] = Field(default_factory=list)
    source_digest: str


def is_test_file_path(path: str) -> bool:
    """Return True when a repository-relative path follows standard test conventions."""
    norm = path.replace("\\", "/").lower()
    name = norm.rsplit("/", 1)[-1]
    if name.startswith("test_") and name.endswith(".py"):
        return True
    if name.endswith("_test.py"):
        return True
    if re.search(r"\.(?:test|spec)\.(?:[cm]?js|tsx?)$", name):
        return True
    return "/tests/" in f"/{norm}" or "/__tests__/" in f"/{norm}"


def detect_framework(file_path: str, source: str) -> TestFramework:
    """Identify test framework from file path and source imports."""
    lower_path = file_path.lower()
    if lower_path.endswith(".py"):
        if "import unittest" in source or "from unittest" in source:
            return "unittest"
        if "import pytest" in source or "from pytest" in source or "assert " in source:
            return "pytest"
        return "unknown"
    if re.search(r"\.(?:[cm]?js|tsx?)$", lower_path):
        if "from 'vitest'" in source or 'from "vitest"' in source:
            return "vitest"
        if "node:test" in source:
            return "node_test"
        if "from '@jest" in source or "jest." in source or "expect(" in source:
            return "jest"
    return "unknown"


def _extract_python_tests(
    file_path: str, source: str, framework: TestFramework
) -> list[DiscoveredTestUnit]:
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return []
    units: list[DiscoveredTestUnit] = []
    for node in ast.walk(tree):
        if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            continue
        if not node.name.startswith("test"):
            continue
        assertions = sum(
            1
            for child in ast.walk(node)
            if isinstance(child, ast.Assert)
            or (
                isinstance(child, ast.Call)
                and isinstance(child.func, ast.Attribute)
                and child.func.attr.startswith("assert")
            )
        )
        names = sorted(
            {
                child.id
                for child in ast.walk(node)
                if isinstance(child, ast.Name) and len(child.id) >= 3
            }
        )
        units.append(
            DiscoveredTestUnit(
                file_path=file_path,
                symbol_name=node.name,
                framework=framework if framework != "unknown" else "pytest",
                assertion_count=assertions,
                line_start=node.lineno,
                referenced_names=names[:30],
            )
        )
    return units


def extract_test_units(file_path: str, source: str) -> list[DiscoveredTestUnit]:
    """Extract test units from Python or JS/TS test source."""
    framework = detect_framework(file_path, source)
    if file_path.lower().endswith(".py"):
        return _extract_python_tests(file_path, source, framework)
    units: list[DiscoveredTestUnit] = []
    for match in _JS_TEST_RE.finditer(source):
        line_no = source[: match.start()].count("\n") + 1
        assertions = len(_JS_ASSERT_RE.findall(source[match.start() : match.start() + 600]))
        units.append(
            DiscoveredTestUnit(
                file_path=file_path,
                symbol_name=match.group("name"),
                framework=framework,
                assertion_count=assertions,
                line_start=line_no,
            )
        )
    return units


def associate_regression_test(
    *,
    repository_id: str,
    defect_id: str,
    issue_number: str | None,
    source_revision: str,
    unit: DiscoveredTestUnit,
    changed_production_symbols: set[str],
    in_fix_commit: bool,
    timing_relation: Literal["before_fix", "same_commit", "after_fix", "unknown"] = "same_commit",
) -> RegressionTestRecord:
    """Conservatively classify whether a test unit is a regression test for a defect."""
    rationale: list[str] = []
    sym_lower = unit.symbol_name.lower()
    issue_hit = bool(
        issue_number and re.search(rf"(?<!\d){re.escape(issue_number)}(?!\d)", sym_lower)
    )
    symbol_overlap = sorted(
        {
            s
            for s in changed_production_symbols
            if len(s) >= 3 and (s.lower() in sym_lower or s in unit.referenced_names)
        }
    )

    if issue_hit:
        rationale.append(f"Test name explicitly references issue #{issue_number}.")
    if symbol_overlap:
        rationale.append(f"References changed production symbol(s): {', '.join(symbol_overlap)}.")
    if in_fix_commit:
        rationale.append("Touched in candidate fix commit.")

    assoc: TestAssociationClass
    epistemic: EpistemicCategory
    if issue_hit and (in_fix_commit or symbol_overlap):
        assoc = "DOCUMENTED_REGRESSION_TEST"
        epistemic = EpistemicCategory.DOCUMENTED
    elif in_fix_commit and symbol_overlap:
        assoc = "STRONG_ASSOCIATION"
        epistemic = EpistemicCategory.HEURISTIC_ASSOCIATION
    elif symbol_overlap:
        assoc = "HEURISTIC_ASSOCIATION"
        epistemic = EpistemicCategory.HEURISTIC_ASSOCIATION
    elif in_fix_commit:
        assoc = "AMBIGUOUS_ASSOCIATION"
        epistemic = EpistemicCategory.HEURISTIC_ASSOCIATION
    else:
        assoc = "NO_CANDIDATE_FOUND"
        epistemic = EpistemicCategory.UNKNOWN

    digest = content_digest(
        {
            "repo": repository_id,
            "defect": defect_id,
            "rev": source_revision,
            "path": unit.file_path,
            "symbol": unit.symbol_name,
        }
    )
    return RegressionTestRecord(
        test_id=f"rtest-{digest[:12]}",
        repository_id=repository_id,
        defect_id=defect_id,
        source_revision=source_revision,
        file_path=unit.file_path,
        symbol_name=unit.symbol_name,
        framework=unit.framework,
        association_class=assoc,
        epistemic_category=epistemic,
        timing_relation=timing_relation,
        rationale=rationale,
        source_digest=digest,
    )
