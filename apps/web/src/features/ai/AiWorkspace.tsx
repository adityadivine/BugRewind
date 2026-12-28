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
    <section className="panel" aria-labelledby="ai-heading">
      <h2 id="ai-heading">Grounded Local AI Research Assistant</h2>
      <p className="tagline">
        {engineConnected
          ? "Connected to local engine. Select an Ollama model in Settings for live synthesis."
          : "Offline / Static preview: runs deterministic cutoff-filtered evidence retrieval locally with zero cloud APIs."}
        {" "}AI cannot approve or execute experiments.
      </p>

      <div className="kv-grid" style={{ marginBottom: "0.75rem" }}>
        <label className="kv-item">
          <div className="kv-label">Investigation Query</div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. token, cache, report"
            style={{ width: "100%", marginTop: "0.25rem" }}
          />
        </label>
        <label className="kv-item">
          <div className="kv-label">Historical Knowledge Cutoff Date</div>
          <input
            type="date"
            value={cutoffDate}
            onChange={(e) => setCutoffDate(e.target.value)}
            style={{ width: "100%", marginTop: "0.25rem" }}
          />
        </label>
      </div>

      <div className="btn-row">
        <button type="button" className="btn btn-primary" onClick={handleSearch}>
          Retrieve Grounded Evidence
        </button>
      </div>

      {results !== null && (
        <div className="kv-item" style={{ marginTop: "0.9rem" }} data-testid="ai-results">
          <div className="kv-label">
            {results.length === 0
              ? "Abstained — Insufficient Evidence Within Cutoff"
              : `Retrieved ${results.length} Evidence Item(s) (≤ ${cutoffDate || "unbounded"})`}
          </div>
          {results.length === 0 ? (
            <p style={{ margin: "0.3rem 0 0", fontSize: "0.85rem" }}>
              No indexed evidence matched your query on or before {cutoffDate}. Future evidence is
              excluded to prevent hindsight leakage.
            </p>
          ) : (
            <ul className="timeline" style={{ marginTop: "0.4rem" }}>
              {results.map((r) => (
                <li key={r.id}>
                  <code>[{r.id}]</code> <strong>{r.date ?? "UNKNOWN"}</strong> — {r.text}{" "}
                  <span className="badge">{r.epistemic}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
