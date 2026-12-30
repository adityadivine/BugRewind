import { useEffect, useState } from "react";

interface ProgressBarProps {
  label: string;
  /** Optional 0..100 determinate percentage; omit for honest indeterminate bar. */
  percent?: number | null;
  note?: string;
  testId?: string;
}

export function ProgressBar({ label, percent = null, note, testId }: ProgressBarProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  const hasPercent = typeof percent === "number" && Number.isFinite(percent);
  const clamped = hasPercent ? Math.min(100, Math.max(0, Math.round(percent))) : null;

  return (
    <div
      className="docker-progress"
      role="status"
      aria-live="polite"
      data-testid={testId ?? "task-progress"}
    >
      <div className="docker-progress-head">
        <span>{label}</span>
        <span className="docker-progress-meta">
          {clamped !== null ? `${clamped}% · ` : ""}
          {elapsedSeconds}s elapsed
        </span>
      </div>
      <div
        className="docker-progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped ?? undefined}
      >
        {clamped !== null ? (
          <div
            className="docker-progress-fill-determinate"
            style={{ width: `${clamped}%` }}
          />
        ) : (
          <div className="docker-progress-fill" />
        )}
      </div>
      {note && (
        <p className="field-hint" style={{ margin: "6px 0 0" }}>
          {note}
        </p>
      )}
    </div>
  );
}
