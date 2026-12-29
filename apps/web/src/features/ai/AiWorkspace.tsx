import { useState } from "react";
import type { InvestigationBundle } from "../../lib/syntheticData";

interface AiWorkspaceProps {
  bundle: InvestigationBundle;
  engineConnected: boolean;
}

interface CitationResult {
  id: string;
  date: string | null;
  epistemic: string;
  text: string;
}

export function AiWorkspace({ bundle, engineConnected }: AiWorkspaceProps) {
  const [query, setQuery] = useState("");
  const [cutoffDate, setCutoffDate] = useState("2026-12-31");
  const [results, setResults] = useState<CitationResult[] | null>(null);

  const handleSearch = () => {
    const q = query.trim().toLowerCase();
    const hits: CitationResult[] = [];

    for (const ev of bundle.lifecycle) {
      if (ev.date && cutoffDate && ev.date > cutoffDate) continue;
      if (!ev.date && cutoffDate) continue;
      const text = `${ev.eventType}: ${ev.label}`;
      if (!q || text.toLowerCase().includes(q)) {
        hits.push({
          id: `lc-${ev.eventType}-${ev.date ?? "unk"}`,
          date: ev.date,
          epistemic: ev.epistemicCategory,
          text,
        });
      }
    }

    for (const d of bundle.defects) {
      const date = d.reportDate ? d.reportDate.slice(0, 10) : null;
      if (date && cutoffDate && date > cutoffDate) continue;
      if (!date && cutoffDate) continue;
      const text = `${d.issueRef} ${d.title} (${d.regressionTest})`;
      if (!q || text.toLowerCase().includes(q)) {
        hits.push({
          id: d.defectId,
          date,
          epistemic: d.epistemicCategory,
          text,
        });
      }
    }

    setResults(hits);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">AI assistant</h1>
          <p className="page-subtitle">
            {engineConnected
              ? "Connected to local engine. Select a local Ollama model in settings for synthesis."
              : "Offline preview: deterministic cutoff-filtered evidence retrieval with zero cloud APIs."}
            {" "}AI cannot approve or execute experiments.
          </p>
        </div>
      </div>

      <div className="workspace-body" style={{ maxWidth: "960px" }}>
        <div className="form-grid">
          <label className="field">
            <span className="field-label">Investigation query</span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. token, cache, report"
            />
          </label>
          <label className="field">
            <span className="field-label">Historical knowledge cutoff date</span>
            <input
              type="date"
              value={cutoffDate}
              onChange={(e) => setCutoffDate(e.target.value)}
            />
          </label>
        </div>

        <div className="btn-row" style={{ marginBottom: "18px" }}>
          <button type="button" className="btn btn-primary" onClick={handleSearch}>
            Retrieve grounded evidence
          </button>
        </div>

        {results !== null && (
          <div className="section" data-testid="ai-results">
            <div className="section-header">
              <h2 className="section-title">
                {results.length === 0
                  ? "Abstained — insufficient evidence within cutoff"
                  : `Retrieved ${results.length} evidence item(s) (≤ ${cutoffDate || "unbounded"})`}
              </h2>
            </div>
            {results.length === 0 ? (
              <div className="info-box">
                <p className="prose">
                  No indexed evidence matched your query on or before {cutoffDate}. Future evidence
                  is excluded to prevent hindsight leakage.
                </p>
              </div>
            ) : (
              <div className="data-grid-wrap">
                <table className="data-grid">
                  <thead>
                    <tr>
                      <th>Citation ID</th>
                      <th>Date</th>
                      <th>Evidence</th>
                      <th>Epistemic category</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <code>[{r.id}]</code>
                        </td>
                        <td>{r.date ?? "UNKNOWN"}</td>
                        <td>{r.text}</td>
                        <td>
                          <span className="epistemic-tag">{r.epistemic}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
