import type { CellStatus } from "../lib/syntheticData";

export const STATUS_META: Record<
  CellStatus,
  { label: string; shortLabel: string; colorVar: string; kind: "pass" | "fail" | "warn" | "neutral" | "info" }
> = {
  PASS: {
    label: "Passed",
    shortLabel: "Passed",
    colorVar: "var(--status-pass)",
    kind: "pass",
  },
  MATCHING_REGRESSION_FAILURE: {
    label: "Defect detected",
    shortLabel: "Defect detected",
    colorVar: "var(--status-fail)",
    kind: "fail",
  },
  OTHER_ASSERTION_FAILURE: {
    label: "Other failure",
    shortLabel: "Other failure",
    colorVar: "var(--status-warn)",
    kind: "warn",
  },
  INCOMPATIBLE: {
    label: "API incompatible",
    shortLabel: "API incompatible",
    colorVar: "var(--status-warn)",
    kind: "warn",
  },
  INFRASTRUCTURE_FAILURE: {
    label: "Infrastructure error",
    shortLabel: "Infra error",
    colorVar: "var(--status-fail)",
    kind: "fail",
  },
  FLAKY: {
    label: "Flaky",
    shortLabel: "Flaky",
    colorVar: "var(--status-warn)",
    kind: "warn",
  },
  SKIPPED: {
    label: "Skipped",
    shortLabel: "Skipped",
    colorVar: "var(--text-tertiary)",
    kind: "neutral",
  },
  UNTESTED: {
    label: "Untested",
    shortLabel: "Untested",
    colorVar: "var(--text-tertiary)",
    kind: "neutral",
  },
  UNKNOWN: {
    label: "Unknown",
    shortLabel: "Unknown",
    colorVar: "var(--status-info)",
    kind: "info",
  },
};

export function StatusIcon({ status, size = 12 }: { status: CellStatus; size?: number }) {
  const meta = STATUS_META[status];
  if (meta.kind === "pass") {
    return (
      <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ color: meta.colorVar, flexShrink: 0 }}>
        <circle cx="6" cy="6" r="4" fill="currentColor" />
      </svg>
    );
  }
  if (meta.kind === "fail") {
    return (
      <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ color: meta.colorVar, flexShrink: 0 }}>
        <rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1.5" fill="currentColor" />
      </svg>
    );
  }
  if (meta.kind === "warn") {
    return (
      <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ color: meta.colorVar, flexShrink: 0 }}>
        <rect
          x="6"
          y="1.2"
          width="6.8"
          height="6.8"
          rx="1"
          transform="rotate(45 6 1.2)"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (meta.kind === "info") {
    return (
      <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ color: meta.colorVar, flexShrink: 0 }}>
        <rect x="1.5" y="5" width="9" height="2" rx="1" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ color: meta.colorVar, flexShrink: 0 }}>
      <circle cx="6" cy="6" r="3.6" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Enterprise inline status indicator (semantic icon + neutral text).
 * Never uses colored rectangular pill backgrounds.
 */
export function StatusIndicator({ status }: { status: CellStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className="status-indicator">
      <StatusIcon status={status} />
      <span>{meta.shortLabel}</span>
    </span>
  );
}
