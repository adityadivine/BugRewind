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
  PASS: "Pass",
  MATCHING_REGRESSION_FAILURE: "Defect Fail",
  OTHER_ASSERTION_FAILURE: "Other Fail",
  INCOMPATIBLE: "API Missing",
  INFRASTRUCTURE_FAILURE: "Infra Error",
  FLAKY: "Flaky",
  SKIPPED: "Skipped",
  UNTESTED: "Untested",
  UNKNOWN: "Unknown",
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
  const [theme, setTheme] = useState<"dark" | "light">("dark");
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

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
  };

  return (
    <div>
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-mark">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="4" stroke="var(--accent)" strokeWidth="1.6" />
              <path d="M15 7.5L10 12L15 16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M8.5 7.5V16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>BugRewind</span>
          </div>
          <span className="topbar-sep" aria-hidden="true">/</span>
          <span className="topbar-context">{bundle.repository.name}</span>
        </div>

        <div className="topbar-right">
          <span className="mode-label" data-testid="mode-badge">
            {engineCaps
              ? `Connected v${engineCaps.version}`
              : bundle.sourceKind === "synthetic_demo"
                ? "Static Mode — Synthetic Demo"
                : "Static Mode — Imported"}
          </span>
          <button type="button" className="theme-btn" onClick={toggleTheme}>
            {theme === "dark" ? "Light" : "Dark"}
          </button>
          <a
            href="https://github.com/adityadivine/BugRewind"
            target="_blank"
            rel="noopener noreferrer"
            className="github-cat-link"
            aria-label="BugRewind repository on GitHub"
          >
            <img
              src={`${import.meta.env.BASE_URL}github-dark.gif`}
              alt=""
              className="hero-mark-dark"
              width={32}
              height={32}
            />
            <img
              src={`${import.meta.env.BASE_URL}github-light.gif`}
              alt=""
              className="hero-mark-light"
              width={32}
              height={32}
            />
          </a>
        </div>
      </header>

      <div className="workspace-layout">
        <aside className="sidebar" aria-label="Workspace navigation">
          {(
            [
              ["Workspace", [["overview", "Observatory"]]],
              [
                "Analysis",
                [
                  ["defects", "Defects & Tests"],
                  ["matrix", "Detectability Matrix"],
                  ["lifecycle", "Lifecycle Timeline"],
                  ["debt", "Detection Debt"],
                ],
              ],
              ["Experiments", [["transplant", "Transplantation Lab"]]],
              [
                "Research",
                [
                  ["crossrepo", "Cross-Repository"],
                  ["library", "Reports & Library"],
                ],
              ],
              ["Assistant", [["ai", "AI Assistant"]]],
              ["System", [["settings", "Engine & Settings"]]],
            ] as Array<[string, Array<[TabId, string]>]>
          ).map(([group, items]) => (
            <div key={group} className="nav-group" role="tablist" aria-label={group}>
              <div className="nav-group-label">{group}</div>
              {items.map(([id, label]) => (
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
            </div>
          ))}
        </aside>

        <main className="workspace-main">
          {activeTab === "overview" && (
            <>
              <section className="page-head" aria-labelledby="obs-heading">
                <div>
                  <p className="eyebrow">Software Archaeology · Retrospective Defect Lab</p>
                  <h1 id="obs-heading" className="page-title">
                    Investigate bugs across the history of software.
                  </h1>
                  <p className="page-desc">
                    Reconstruct historical defects, transplant later regression tests into earlier
                    revisions under controlled isolation, and inspect evidence-backed detectability
                    without conflating heuristics with facts.
                  </p>
                </div>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setActiveTab("matrix")}
                  >
                    Open Detectability Matrix →
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setActiveTab("transplant")}
                  >
                    Transplantation Lab
                  </button>
                </div>
              </section>

              <div className="metric-strip" aria-label="Investigation summary">
                <div className="metric-cell">
                  <div className="metric-label">Sampled Revisions</div>
                  <div className="metric-value">{bundle.repository.sampledRevisions.length}</div>
                </div>
                <div className="metric-cell">
                  <div className="metric-label">Candidate Defects</div>
                  <div className="metric-value">{bundle.defects.length}</div>
                </div>
                <div className="metric-cell">
                  <div className="metric-label">Stack</div>
                  <div className="metric-value">
                    {bundle.repository.language} / {bundle.repository.framework}
                  </div>
                </div>
                <div className="metric-cell">
                  <div className="metric-label">Execution Mode</div>
                  <div className="metric-value">{engineCaps ? "Connected" : "Static"}</div>
                </div>
              </div>

              <section className="panel">
                <div className="panel-head">
                  <h2>Historical Defect Landscape</h2>
                  <span className="meta-text">
                    {bundle.repository.historyScope} · click any cell to inspect evidence
                  </span>
                </div>
                <div className="matrix-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Defect / Test</th>
                        {bundle.repository.sampledRevisions.map((rev) => (
                          <th key={rev}>{rev}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {bundle.matrix.map((row) => (
                        <tr key={row.testId}>
                          <td>
                            <strong>{row.label}</strong>
                          </td>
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
                                  onClick={() => {
                                    setSelectedCell({
                                      testLabel: row.label,
                                      rev,
                                      status: cell.status,
                                      evidenceId: cell.evidenceId,
                                      note: cell.note,
                                    });
                                    setActiveTab("matrix");
                                  }}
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
                <div className="legend-row">
                  <span className="legend-item">
                    <span className="legend-dot" style={{ background: "var(--pass)" }} /> Pass
                  </span>
                  <span className="legend-item">
                    <span className="legend-dot" style={{ background: "var(--fail)" }} /> Defect Fail
                  </span>
                  <span className="legend-item">
                    <span className="legend-dot" style={{ background: "var(--warn)" }} /> API Missing / Other Fail
                  </span>
                  <span className="legend-item">
                    <span className="legend-dot" style={{ background: "var(--unknown)" }} /> Untested (never interpolated)
                  </span>
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h2>Defects Under Investigation</h2>
                  <span className="meta-text">
                    {bundle.defects.length} defects · unknown discovery dates preserved
                  </span>
                </div>
                <div className="matrix-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Defect</th>
                        <th>Fix Association</th>
                        <th>Earliest Observed</th>
                        <th>Observed Opportunity</th>
                        <th>Discovery Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bundle.defects.map((d) => (
                        <tr key={d.defectId}>
                          <td>
                            <strong>{d.issueRef}</strong> {d.title}
                          </td>
                          <td><code>{d.fixClass}</code></td>
                          <td><code>{d.earliestObservedRev ?? "Unknown"}</code></td>
                          <td>{d.opportunityDays !== null ? `${d.opportunityDays} days` : "Unknown"}</td>
                          <td>{d.discoveryDate ?? "Unknown"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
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
            <div className="kv-grid" style={{ marginTop: "0.9rem" }}>
              <label className="kv-item">
                <div className="kv-label">Engine URL</div>
                <input
                  type="url"
                  value={engineUrl}
                  onChange={(e) => setEngineUrl(e.target.value)}
                  style={{ width: "100%", marginTop: "0.35rem" }}
                />
              </label>
              <label className="kv-item">
                <div className="kv-label">Ephemeral Bearer Token</div>
                <input
                  type="password"
                  value={engineToken}
                  onChange={(e) => setEngineToken(e.target.value)}
                  placeholder="Paste session token"
                  style={{ width: "100%", marginTop: "0.35rem" }}
                />
              </label>
            </div>
            <div className="btn-row" style={{ marginTop: "0.9rem" }}>
              <button type="button" className="btn btn-primary" onClick={handleConnectEngine}>
                Connect Local Engine
              </button>
            </div>
            <div className="grid-3" style={{ marginTop: "1.25rem" }}>
              <div className="cli-card">
                <div className="cli-card-label">1. Check Environment</div>
                <code className="cli-cmd">bugrewind doctor</code>
              </div>
              <div className="cli-card">
                <div className="cli-card-label">2. Read-Only History Scan</div>
                <code className="cli-cmd">bugrewind history scan . --max-commits 50</code>
              </div>
              <div className="cli-card">
                <div className="cli-card-label">3. Start Loopback API</div>
                <code className="cli-cmd">bugrewind serve --host 127.0.0.1</code>
              </div>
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
    </div>
  );
}
