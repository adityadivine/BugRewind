import { useState, type ChangeEvent } from "react";
import { AiWorkspace } from "../features/ai/AiWorkspace";
import { fetchEngineCapabilities, type EngineCapabilities } from "../lib/engineClient";
import {
  exportDetectabilityCsv,
  exportMarkdownReport,
  exportSafeHtmlReport,
} from "../lib/reports";
import { SYNTHETIC_DEMO, type CellStatus, type InvestigationBundle } from "../lib/syntheticData";

type TabId =
  | "overview"
  | "defects"
  | "transplant"
  | "matrix"
  | "lifecycle"
  | "debt"
  | "crossrepo"
  | "ai"
  | "library"
  | "settings";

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

function downloadText(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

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

  // Transplantation lab state (immutable preview + human approval gate)
  const [txTestId, setTxTestId] = useState<string>(SYNTHETIC_DEMO.defects[0].defectId);
  const [txTargetRev, setTxTargetRev] = useState<string>("v1.1");
  const [txMode, setTxMode] = useState<"EXACT" | "MECHANICAL_ADAPTATION" | "ASSISTED_ADAPTATION">(
    "EXACT"
  );
  const [humanApproved, setHumanApproved] = useState<boolean>(false);

  // Connected local engine state (token strictly in memory, never persisted)
  const [engineUrl, setEngineUrl] = useState<string>("http://127.0.0.1:8765");
  const [engineToken, setEngineToken] = useState<string>("");
  const [engineCaps, setEngineCaps] = useState<EngineCapabilities | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<InvestigationBundle>;
      if (parsed.schema_version !== "1.0.0" || !parsed.investigation_id || !parsed.title) {
        throw new Error(
          "Invalid investigation bundle: requires schema_version 1.0.0, investigation_id, title."
        );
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

  const handleConnectEngine = async () => {
    setEngineError(null);
    setEngineCaps(null);
    try {
      const caps = await fetchEngineCapabilities(engineUrl, engineToken);
      setEngineCaps(caps);
    } catch (err) {
      setEngineError(err instanceof Error ? err.message : "Failed to connect to local engine.");
    }
  };

  const selectedDefect =
    bundle.defects.find((d) => d.defectId === txTestId) ?? bundle.defects[0];

  return (
    <div className="app-shell">
      <header className="header">
        <div className="brand">
          <h1>BugRewind</h1>
          <p className="tagline">Rewind history. Rediscover bugs. Rethink detection.</p>
        </div>
        <span className="badge" data-testid="mode-badge">
          {engineCaps
            ? `Connected Mode — Engine v${engineCaps.version}`
            : bundle.sourceKind === "synthetic_demo"
              ? "Static Mode — Synthetic Demo"
              : "Static Mode — Imported Investigation"}
        </span>
      </header>

      <nav className="nav-tabs" role="tablist" aria-label="Workbench sections">
        {(
          [
            ["overview", "Observatory"],
            ["defects", "Defects & Tests"],
            ["transplant", "Transplantation Lab"],
            ["matrix", "Detectability Matrix"],
            ["lifecycle", "Lifecycle Timeline"],
            ["debt", "Detection Debt"],
            ["crossrepo", "Cross-Repository"],
            ["ai", "AI Assistant"],
            ["library", "Reports & Library"],
            ["settings", "Engine & Settings"],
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

        {activeTab === "transplant" && (
          <section className="panel" aria-labelledby="tx-heading">
            <h2 id="tx-heading">Historical Transplantation Laboratory</h2>
            <p className="tagline">
              Preview an immutable experiment plan before execution. Static mode never executes
              untrusted repository code; human approval is mandatory and AI cannot grant approval.
            </p>
            <div className="kv-grid" style={{ marginBottom: "0.9rem" }}>
              <label className="kv-item">
                <div className="kv-label">Regression Test</div>
                <select
                  aria-label="Select regression test"
                  value={txTestId}
                  onChange={(e) => {
                    setTxTestId(e.target.value);
                    setHumanApproved(false);
                  }}
                  style={{ width: "100%", marginTop: "0.25rem" }}
                >
                  {bundle.defects.map((d) => (
                    <option key={d.defectId} value={d.defectId}>
                      {d.issueRef} — {d.regressionTest}
                    </option>
                  ))}
                </select>
              </label>
              <label className="kv-item">
                <div className="kv-label">Target Revision</div>
                <select
                  aria-label="Select target revision"
                  value={txTargetRev}
                  onChange={(e) => {
                    setTxTargetRev(e.target.value);
                    setHumanApproved(false);
                  }}
                  style={{ width: "100%", marginTop: "0.25rem" }}
                >
                  {bundle.repository.sampledRevisions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
              <label className="kv-item">
                <div className="kv-label">Adaptation Mode</div>
                <select
                  aria-label="Select adaptation mode"
                  value={txMode}
                  onChange={(e) => {
                    setTxMode(
                      e.target.value as "EXACT" | "MECHANICAL_ADAPTATION" | "ASSISTED_ADAPTATION"
                    );
                    setHumanApproved(false);
                  }}
                  style={{ width: "100%", marginTop: "0.25rem" }}
                >
                  <option value="EXACT">EXACT (assertions untouched)</option>
                  <option value="MECHANICAL_ADAPTATION">MECHANICAL_ADAPTATION</option>
                  <option value="ASSISTED_ADAPTATION">ASSISTED_ADAPTATION</option>
                </select>
              </label>
            </div>
            <div className="kv-item">
              <div className="kv-label">Experiment Protocol Summary</div>
              <p style={{ margin: "0.35rem 0", fontSize: "0.85rem" }}>
                Test: <code>{selectedDefect.regressionTest}</code> → Target:{" "}
                <code>{txTargetRev}</code> | Mode: <code>{txMode}</code> | Network:{" "}
                <code>none</code> | Rootfs: <code>read-only</code> | User:{" "}
                <code>65534:65534</code>
              </p>
              <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontSize: "0.85rem" }}>
                <input
                  type="checkbox"
                  checked={humanApproved}
                  onChange={(e) => setHumanApproved(e.target.checked)}
                />
                I confirm explicit human review of this immutable plan (AI cannot approve).
              </label>
              <div className="btn-row" style={{ marginTop: "0.6rem" }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!humanApproved || !engineCaps?.isolation_ready}
                >
                  {engineCaps?.isolation_ready
                    ? "Run Isolated Experiment"
                    : "Requires Connected Engine + Isolation"}
                </button>
              </div>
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
                      <td>
                        {d.issueRef} {d.title}
                      </td>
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

        {activeTab === "crossrepo" && (
          <section className="panel" aria-labelledby="cr-heading">
            <h2 id="cr-heading">Cross-Repository Observatory (Synthetic Illustrative View)</h2>
            <p className="tagline">
              Pooled metrics report explicit denominators; correlations do not prove causality.
            </p>
            <div className="matrix-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Repository</th>
                    <th>Language</th>
                    <th>Defects</th>
                    <th>Executable / Sampled</th>
                    <th>Compatibility Ratio</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>acme/auth-core (SYNTHETIC)</td>
                    <td>Python</td>
                    <td>3</td>
                    <td>13 / 15</td>
                    <td>0.8667</td>
                  </tr>
                  <tr>
                    <td>acme/billing-web (SYNTHETIC)</td>
                    <td>TypeScript</td>
                    <td>2</td>
                    <td>7 / 10</td>
                    <td>0.7000</td>
                  </tr>
                  <tr>
                    <td><strong>Pooled Total</strong></td>
                    <td>Mixed</td>
                    <td><strong>5</strong></td>
                    <td><strong>20 / 25</strong></td>
                    <td><strong>0.8000</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "ai" && (
          <AiWorkspace bundle={bundle} engineConnected={engineCaps !== null} />
        )}

        {activeTab === "library" && (
          <section className="panel" aria-labelledby="lib-heading">
            <h2 id="lib-heading">Reports &amp; Investigation Library</h2>
            <p>
              Export the active investigation safely (CSV formula-injection guarded, HTML escaped)
              or import a portable BugRewind JSON bundle (<code>schema_version: 1.0.0</code>).
            </p>
            <div className="btn-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  downloadText(
                    `${bundle.investigation_id}.json`,
                    JSON.stringify(bundle, null, 2),
                    "application/json"
                  )
                }
              >
                Export JSON
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  downloadText(
                    `${bundle.investigation_id}.csv`,
                    exportDetectabilityCsv(bundle),
                    "text/csv"
                  )
                }
              >
                Export CSV
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  downloadText(
                    `${bundle.investigation_id}.md`,
                    exportMarkdownReport(bundle),
                    "text/markdown"
                  )
                }
              >
                Export Markdown
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  downloadText(
                    `${bundle.investigation_id}.html`,
                    exportSafeHtmlReport(bundle),
                    "text/html"
                  )
                }
              >
                Export Safe HTML
              </button>
              <label className="btn">
                Import JSON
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
                Reset Demo
              </button>
            </div>
            {importError && <div className="error-banner">{importError}</div>}
          </section>
        )}

        {activeTab === "settings" && (
          <section className="panel" aria-labelledby="set-heading">
            <h2 id="set-heading">Local Engine Connection &amp; Settings</h2>
            <p className="tagline">
              Loopback only (<code>127.0.0.1</code> / <code>localhost</code>). Ephemeral bearer
              tokens remain in memory and are never written to browser storage.
            </p>
            <div className="kv-grid">
              <label className="kv-item">
                <div className="kv-label">Engine URL</div>
                <input
                  type="url"
                  value={engineUrl}
                  onChange={(e) => setEngineUrl(e.target.value)}
                  style={{ width: "100%", marginTop: "0.25rem" }}
                />
              </label>
              <label className="kv-item">
                <div className="kv-label">Ephemeral Bearer Token</div>
                <input
                  type="password"
                  value={engineToken}
                  onChange={(e) => setEngineToken(e.target.value)}
                  placeholder="Paste session token"
                  style={{ width: "100%", marginTop: "0.25rem" }}
                />
              </label>
            </div>
            <div className="btn-row" style={{ marginTop: "0.75rem" }}>
              <button type="button" className="btn btn-primary" onClick={handleConnectEngine}>
                Connect Local Engine
              </button>
            </div>
            {engineError && <div className="error-banner">{engineError}</div>}
            {engineCaps && (
              <div className="kv-item" style={{ marginTop: "0.75rem" }}>
                <div className="kv-label">Connected Engine Capabilities</div>
                <p style={{ margin: "0.25rem 0 0", fontSize: "0.85rem" }}>
                  Version: <code>{engineCaps.version}</code> | Isolation:{" "}
                  <code>{engineCaps.isolation_runtime ?? "UNAVAILABLE"}</code> | Shell endpoints:{" "}
                  <code>{String(engineCaps.shell_endpoints_enabled)}</code>
                </p>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
