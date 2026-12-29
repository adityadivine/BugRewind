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

export function StatusIcon({ status, size = 14 }: { status: CellStatus; size?: number }) {
  const meta = STATUS_META[status];
  if (meta.kind === "pass") {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ color: meta.colorVar, flexShrink: 0 }}>
        <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5.2 8.2L7.1 10.1L10.9 6.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (meta.kind === "fail") {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ color: meta.colorVar, flexShrink: 0 }}>
        <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5.8 5.8L10.2 10.2M10.2 5.8L5.8 10.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (meta.kind === "warn") {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ color: meta.colorVar, flexShrink: 0 }}>
        <path d="M8 2.2L14 13H2L8 2.2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M8 6.4V9.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="8" cy="11.3" r="0.7" fill="currentColor" />
      </svg>
    );
  }
  if (meta.kind === "info") {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ color: meta.colorVar, flexShrink: 0 }}>
        <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 7.3V10.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="8" cy="5.2" r="0.7" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ color: meta.colorVar, flexShrink: 0 }}>
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.35" strokeDasharray="2.5 2.2" />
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
