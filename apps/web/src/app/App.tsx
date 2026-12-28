import { useState, type ChangeEvent } from "react";
import { SYNTHETIC_DEMO, type CellStatus, type InvestigationBundle } from "../lib/syntheticData";

type TabId = "overview" | "defects" | "matrix" | "lifecycle" | "debt" | "library";

const STATUS_SHORT: Record<CellStatus, string> = {
  PASS: "PASS",
  MATCHING_REGRESSION_FAILURE: "FAIL",
  OTHER_ASSERTION_FAILURE: "OTHER",
  INCOMPATIBLE: "API-",
  INFRASTRUCTURE_FAILURE: "INFRA",
  FLAKY: "FLAKY",
  SKIPPED: "SKIP",
  UNTESTED: "?",
  UNKNOWN: "?",
};

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [bundle, setBundle] = useState<InvestigationBundle>(SYNTHETIC_DEMO);
  const [selectedCell, setSelectedCell] = useState<{
    testLabel: string;
    rev: string;
    status: CellStatus;
    evidenceId?: string;
    note: string;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<InvestigationBundle>;
      if (parsed.schema_version !== "1.0.0" || !parsed.investigation_id || !parsed.title) {
        throw new Error("Invalid investigation bundle: requires schema_version 1.0.0, investigation_id, title.");
      }
      setBundle({
        ...SYNTHETIC_DEMO,
        ...parsed,
        sourceKind: "imported",
      });
      setActiveTab("matrix");
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Failed to import investigation JSON.");
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${bundle.investigation_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-shell">
      <header className="header">
        <div className="brand">
          <h1>BugRewind</h1>
          <p className="tagline">Rewind history. Rediscover bugs. Rethink detection.</p>
        </div>
        <span className="badge" data-testid="mode-badge">
          {bundle.sourceKind === "synthetic_demo"
            ? "Static Mode — Synthetic Demo"
            : "Static Mode — Imported Investigation"}
        </span>
      </header>

      <nav className="nav-tabs" role="tablist" aria-label="Workbench sections">
        {(
          [
            ["overview", "Observatory"],
            ["defects", "Defects & Tests"],
            ["matrix", "Detectability Matrix"],
            ["lifecycle", "Lifecycle Timeline"],
            ["debt", "Detection Debt"],
            ["library", "Import / Export"],
          ] as Array<[TabId, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={activeTab === id}
            className="nav-tab"
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <main>
        {activeTab === "overview" && (
          <section className="panel" aria-labelledby="obs-heading">
            <h2 id="obs-heading">Repository Observatory</h2>
            <p>
              Investigating how much earlier historical software defects could have been detected
              using real Git history, regression test transplantation, and evidence-backed
              experiments. Static mode does not execute repository code.
            </p>
            <div className="kv-grid">
              <div className="kv-item">
                <div className="kv-label">Repository</div>
                <div className="kv-value">{bundle.repository.name}</div>
              </div>
              <div className="kv-item">
                <div className="kv-label">Language / Framework</div>
                <div className="kv-value">
                  {bundle.repository.language} / {bundle.repository.framework}
                </div>
              </div>
              <div className="kv-item">
                <div className="kv-label">History Scope</div>
                <div className="kv-value">{bundle.repository.historyScope}</div>
              </div>
              <div className="kv-item">
                <div className="kv-label">Candidate Defects</div>
                <div className="kv-value">{bundle.defects.length}</div>
              </div>
            </div>
            <p className="tagline" style={{ marginTop: "0.9rem" }}>
              Local engine quick start: <code>bugrewind doctor</code>
            </p>
          </section>
        )}

        {activeTab === "defects" && (
          <section className="panel" aria-labelledby="def-heading">
            <h2 id="def-heading">Defect &amp; Regression Test Explorer</h2>
            <div className="matrix-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Defect</th>
                    <th>Fix Classification</th>
                    <th>Regression Test</th>
                    <th>Discovery Date</th>
                    <th>Epistemic</th>
                  </tr>
                </thead>
                <tbody>
                  {bundle.defects.map((d) => (
                    <tr key={d.defectId}>
                      <td>
                        <strong>{d.issueRef}</strong> {d.title}
                      </td>
                      <td><code>{d.fixClass}</code></td>
                      <td><code>{d.regressionTest}</code></td>
                      <td>{d.discoveryDate ?? "UNKNOWN"}</td>
                      <td><code>{d.epistemicCategory}</code></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "matrix" && (
          <section className="panel" aria-labelledby="matrix-heading">
            <h2 id="matrix-heading">Historical Detectability Matrix</h2>
            <p className="tagline">
              {bundle.sourceKind === "synthetic_demo"
                ? "Synthetic preview only — select any cell to inspect its evidence record."
                : "Imported investigation artifact — untested cells remain explicitly marked '?'."}
            </p>
            <div className="matrix-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Regression Test</th>
                    {bundle.repository.sampledRevisions.map((rev) => (
                      <th key={rev}>{rev}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bundle.matrix.map((row) => (
                    <tr key={row.testId}>
                      <td>{row.label}</td>
                      {bundle.repository.sampledRevisions.map((rev) => {
                        const cell = row.cells[rev] ?? {
                          status: "UNTESTED" as CellStatus,
                          note: "Not executed — never interpolated.",
                        };
                        return (
                          <td key={rev}>
                            <button
                              type="button"
                              className={`cell-btn cell-${cell.status}`}
                              aria-label={`${row.label} at ${rev}: ${cell.status}`}
                              onClick={() =>
                                setSelectedCell({
                                  testLabel: row.label,
                                  rev,
                                  status: cell.status,
                                  evidenceId: cell.evidenceId,
                                  note: cell.note,
                                })
                              }
                            >
                              {STATUS_SHORT[cell.status]}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {selectedCell && (
              <div className="kv-item" style={{ marginTop: "0.9rem" }} data-testid="evidence-drawer">
                <div className="kv-label">Evidence Inspector — {selectedCell.rev}</div>
                <div className="kv-value">
                  {selectedCell.testLabel} → {selectedCell.status}
                </div>
                <p style={{ margin: "0.3rem 0 0", fontSize: "0.875rem" }}>
                  {selectedCell.note}{" "}
                  {selectedCell.evidenceId && <code>({selectedCell.evidenceId})</code>}
                </p>
              </div>
            )}
          </section>
        )}

        {activeTab === "lifecycle" && (
          <section className="panel" aria-labelledby="lc-heading">
            <h2 id="lc-heading">Defect Lifecycle Timeline</h2>
            <ul className="timeline">
              {bundle.lifecycle.map((ev) => (
                <li key={`${ev.eventType}-${ev.date ?? "unknown"}`}>
                  <strong>{ev.date ?? "UNKNOWN DATE"}</strong> — <code>{ev.eventType}</code>:{" "}
                  {ev.label} <span className="badge">{ev.epistemicCategory}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {activeTab === "debt" && (
          <section className="panel" aria-labelledby="debt-heading">
            <h2 id="debt-heading">Detection Debt Observatory</h2>
            <p className="tagline">
              Retrospective opportunity intervals do not prove historical foreseeability. Unknown
              discovery dates are never fabricated.
            </p>
            <div className="matrix-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Defect</th>
                    <th>Observed Opportunity (days)</th>
                    <th>Earliest Sampled Rev</th>
                    <th>Report Date</th>
                    <th>Repair Date</th>
                  </tr>
                </thead>
                <tbody>
                  {bundle.defects.map((d) => (
                    <tr key={d.defectId}>
                      <td>{d.issueRef} {d.title}</td>
                      <td>{d.opportunityDays ?? "UNKNOWN"}</td>
                      <td><code>{d.earliestObservedRev ?? "UNKNOWN"}</code></td>
                      <td>{d.reportDate ? d.reportDate.slice(0, 10) : "UNKNOWN"}</td>
                      <td>{d.repairDate ? d.repairDate.slice(0, 10) : "UNKNOWN"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "library" && (
          <section className="panel" aria-labelledby="lib-heading">
            <h2 id="lib-heading">Investigation Library — Import / Export</h2>
            <p>
              Export the active investigation as a portable JSON bundle (schema <code>1.0.0</code>),
              or import an investigation artifact generated by the BugRewind CLI/engine.
            </p>
            <div className="btn-row">
              <button type="button" className="btn btn-primary" onClick={handleExport}>
                Export JSON Bundle
              </button>
              <label className="btn">
                Import JSON Bundle
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImport}
                  style={{ display: "none" }}
                />
              </label>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setBundle(SYNTHETIC_DEMO);
                  setImportError(null);
                }}
              >
                Reset to Synthetic Demo
              </button>
            </div>
            {importError && <div className="error-banner">{importError}</div>}
          </section>
        )}
      </main>
    </div>
  );
}
