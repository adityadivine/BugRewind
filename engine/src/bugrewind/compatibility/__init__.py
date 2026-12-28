"""Static compatibility prediction separating inference from observed execution."""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from bugrewind.contracts import ContractModel, EpistemicCategory
from bugrewind.reconstruction import ReconstructionArtifact

CompatibilityStatus = Literal[
    "COMPATIBLE",
    "COMPATIBLE_WITH_MECHANICAL_ADAPTATION",
    "REQUIRES_ASSISTED_ADAPTATION",
    "TARGET_API_MISSING",
    "DEPENDENCY_BLOCKED",
    "FRAMEWORK_BLOCKED",
    "ENVIRONMENT_BLOCKED",
    "RECONSTRUCTION_INCOMPLETE",
    "UNKNOWN",
]


class CompatibilityAssessment(ContractModel):
    """Static compatibility assessment for transplanting a test into a target revision."""

    test_id: str
    source_revision: str
    target_revision: str
    status: CompatibilityStatus
    epistemic_category: EpistemicCategory = EpistemicCategory.STATIC_INFERENCE
    missing_symbols: list[str] = Field(default_factory=list)
    missing_dependencies: list[str] = Field(default_factory=list)
    reasons: list[str] = Field(default_factory=list)


def assess_compatibility(
    artifact: ReconstructionArtifact,
    *,
    target_revision: str,
    target_symbols: set[str] | None = None,
    target_available_modules: set[str] | None = None,
    rename_map: dict[str, str] | None = None,
) -> CompatibilityAssessment:
    """Predict static compatibility without executing untrusted target code."""
    missing_deps: list[str] = []
    if target_available_modules is not None:
        missing_deps = sorted(
            m for m in artifact.imported_modules if m not in target_available_modules
        )

    missing_syms: list[str] = []
    mechanically_mappable: list[str] = []
    if target_symbols is not None:
        for qual in artifact.imported_symbols:
            sym = qual.split(":", 1)[-1]
            if sym in target_symbols:
                continue
            if rename_map and sym in rename_map and rename_map[sym] in target_symbols:
                mechanically_mappable.append(f"{sym}->{rename_map[sym]}")
            else:
                missing_syms.append(sym)

    reasons: list[str] = []
    status: CompatibilityStatus
    if missing_deps:
        status = "DEPENDENCY_BLOCKED"
        reasons.append(f"Target missing module(s): {', '.join(missing_deps)}.")
    elif missing_syms:
        status = "TARGET_API_MISSING"
        reasons.append(f"Target missing symbol(s): {', '.join(missing_syms)}.")
    elif mechanically_mappable:
        status = "COMPATIBLE_WITH_MECHANICAL_ADAPTATION"
        reasons.append(f"Rename mapping available for: {', '.join(mechanically_mappable)}.")
    elif target_symbols is not None or target_available_modules is not None:
        status = "COMPATIBLE"
        reasons.append("All checked imports and symbols are present in target revision.")
    else:
        status = "UNKNOWN"
        reasons.append("Insufficient target symbol/dependency inventory for static assessment.")

    return CompatibilityAssessment(
        test_id=artifact.test_id,
        source_revision=artifact.source_revision,
        target_revision=target_revision,
        status=status,
        missing_symbols=missing_syms,
        missing_dependencies=missing_deps,
        reasons=reasons,
    )
