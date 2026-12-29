import { useEffect, useState } from "react";
import {
  isBrowserLlmLoaded,
  loadBrowserLlm,
  summarizeWithBrowserLlm,
} from "../../lib/browserLlm";
import {
  fetchAiStatus,
  retrieveAiEvidence,
  synthesizeAiReport,
  type AiSynthesisResult,
  type OllamaStatus,
} from "../../lib/engineClient";
import type { InvestigationBundle } from "../../lib/syntheticData";

interface AiWorkspaceProps {
  bundle: InvestigationBundle;
  engineConnected: boolean;
  engineUrl?: string;
  engineToken?: string;
}

interface CitationResult {
  id: string;
  date: string | null;
  epistemic: string;
  text: string;
}

export function AiWorkspace({
  bundle,
  engineConnected,
  engineUrl = "",
  engineToken = "",
}: AiWorkspaceProps) {
  const [query, setQuery] = useState("");
  const [cutoffDate, setCutoffDate] = useState("2026-12-31");
  const [results, setResults] = useState<CitationResult[] | null>(null);
  const [retrievalEngine, setRetrievalEngine] = useState<string>("offline-filter");
  const [ollama, setOllama] = useState<OllamaStatus | null>(null);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [synthesis, setSynthesis] = useState<AiSynthesisResult | null>(null);
  const [synthError, setSynthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [browserLlmReady, setBrowserLlmReady] = useState<boolean>(isBrowserLlmLoaded());
  const [browserLlmStatus, setBrowserLlmStatus] = useState<string | null>(null);
  const [browserLlmLoading, setBrowserLlmLoading] = useState<boolean>(false);
  const [browserSummary, setBrowserSummary] = useState<string | null>(null);

  useEffect(() => {
    if (!engineConnected || !engineUrl || !engineToken) {
      setOllama(null);
      return;
    }
    let cancelled = false;
    fetchAiStatus(engineUrl, engineToken)
      .then((status) => {
        if (!cancelled) setOllama(status);
      })
      .catch(() => {
        if (!cancelled) setOllama(null);
      });
    return () => {
      cancelled = true;
    };
  }, [engineConnected, engineUrl, engineToken]);

  const runOfflineFilter = (q: string) => {
    const ql = q.toLowerCase();
    const hits: CitationResult[] = [];
    for (const ev of bundle.lifecycle) {
      if (ev.date && cutoffDate && ev.date > cutoffDate) continue;
      if (!ev.date && cutoffDate) continue;
      const text = `${ev.eventType}: ${ev.label}`;
      if (!ql || text.toLowerCase().includes(ql)) {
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
      if (!ql || text.toLowerCase().includes(ql)) {
        hits.push({
          id: d.defectId,
          date,
          epistemic: d.epistemicCategory,
          text,
        });
      }
    }
    setRetrievalEngine("offline-filter");
    setResults(hits);
  };

  const handleSearch = async () => {
    const q = query.trim();
    if (!engineConnected || !engineUrl || !engineToken || !q) {
      runOfflineFilter(q);
      return;
    }
    setLoading(true);
    try {
      const items = [
        ...bundle.lifecycle.map((ev) => ({
          evidence_id: `lc-${ev.eventType}-${ev.date ?? "unk"}`,
          repository_id: bundle.repository_id,
          source_timestamp: ev.date,
          content: `${ev.eventType}: ${ev.label}`,
        })),
        ...bundle.defects.map((d) => ({
          evidence_id: d.defectId,
          repository_id: bundle.repository_id,
          defect_id: d.defectId,
          source_timestamp: d.reportDate ? d.reportDate.slice(0, 10) : d.repairDate?.slice(0, 10) ?? null,
          content: `${d.issueRef} ${d.title} (${d.regressionTest})`,
        })),
      ];
      const resp = await retrieveAiEvidence(engineUrl, engineToken, {
        query: q,
        cutoff_date: cutoffDate || undefined,
        repository_id: bundle.repository_id,
        items,
      });
      setRetrievalEngine(resp.engine);
      setResults(
        resp.results.map((r) => ({
          id: r.evidence_id,
          date: r.source_timestamp ? r.source_timestamp.slice(0, 10) : null,
          epistemic: "DETERMINISTIC_FINDING",
          text: r.content,
        }))
      );
    } catch {
      runOfflineFilter(q);
    } finally {
      setLoading(false);
    }
  };

  const handleSynthesize = async () => {
    const q = query.trim();
    if (!engineConnected || !engineUrl || !engineToken || !q) return;
    setSynthError(null);
    setSynthesis(null);
    setLoading(true);
    try {
      const items = [
        ...bundle.lifecycle.map((ev) => ({
          evidence_id: `lc-${ev.eventType}-${ev.date ?? "unk"}`,
          repository_id: bundle.repository_id,
          source_timestamp: ev.date,
          content: `${ev.eventType}: ${ev.label}`,
        })),
        ...bundle.defects.map((d) => ({
          evidence_id: d.defectId,
          repository_id: bundle.repository_id,
          defect_id: d.defectId,
          source_timestamp: d.reportDate
            ? d.reportDate.slice(0, 10)
            : d.repairDate?.slice(0, 10) ?? null,
          content: `${d.issueRef} ${d.title} (${d.regressionTest})`,
        })),
      ];
      const res = await synthesizeAiReport(engineUrl, engineToken, {
        query: q,
        repository_id: bundle.repository_id,
        cutoff_date: cutoffDate || undefined,
        model: selectedModel || undefined,
        items,
      });
      setSynthesis(res);
    } catch (err) {
      setSynthError(err instanceof Error ? err.message : "Failed to synthesize report.");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadBrowserLlm = async () => {
    setSynthError(null);
    setBrowserLlmLoading(true);
    try {
      await loadBrowserLlm((status) => setBrowserLlmStatus(status));
      setBrowserLlmReady(true);
    } catch (err) {
      setSynthError(
        err instanceof Error ? err.message : "Failed to load SmolLM2-135M in browser."
      );
      setBrowserLlmStatus(null);
    } finally {
      setBrowserLlmLoading(false);
    }
  };

  const handleSummarizeInBrowser = async () => {
    if (!results || results.length === 0) return;
    setSynthError(null);
    setBrowserSummary(null);
    setBrowserLlmLoading(true);
    try {
      const lines = results.map((r) => `[${r.id} | ${r.date ?? "UNKNOWN"}] ${r.text}`);
      const text = await summarizeWithBrowserLlm(query.trim() || "evidence summary", lines);
      setBrowserSummary(text);
    } catch (err) {
      setSynthError(err instanceof Error ? err.message : "In-browser summarization failed.");
    } finally {
      setBrowserLlmLoading(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">AI assistant</h1>
          <p className="page-subtitle">
            {engineConnected
              ? "Connected to local engine: uses SQLite FTS5 cutoff-filtered retrieval with secret redaction."
              : "Offline mode: deterministic cutoff-filtered evidence retrieval with zero cloud APIs."}{" "}
            AI cannot approve or execute experiments.
          </p>
        </div>
      </div>

      <div className="workspace-body" style={{ maxWidth: "960px" }}>
        {engineConnected && (
          <div className="info-box" style={{ marginBottom: "16px" }}>
            <div className="section-header" style={{ marginBottom: 0 }}>
              <span>
                <strong>Local Ollama status:</strong>{" "}
                {ollama === null
                  ? "Checking..."
                  : ollama.available
                    ? `Connected (${ollama.installed_models.length} local model${ollama.installed_models.length === 1 ? "" : "s"} installed)`
                    : "Not running (optional; deterministic LangGraph + SQLite FTS5 still work offline)"}
              </span>
              {ollama?.available && ollama.installed_models.length > 0 && (
                <select
                  aria-label="Select local Ollama model"
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                >
                  <option value="">Deterministic LangGraph report (no LLM)</option>
                  {ollama.installed_models.map((m) => (
                    <option key={m} value={m}>
                      Ollama: {m}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        )}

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

        <div className="btn-row" style={{ marginBottom: "16px" }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading}
            onClick={handleSearch}
          >
            {loading ? "Retrieving..." : "Retrieve grounded evidence"}
          </button>
          {engineConnected && (
            <button
              type="button"
              className="btn"
              disabled={loading || !query.trim()}
              onClick={handleSynthesize}
            >
              {selectedModel
                ? `Synthesize with ${selectedModel}`
                : "Synthesize report (LangGraph)"}
            </button>
          )}
          {!browserLlmReady ? (
            <button
              type="button"
              className="btn"
              disabled={browserLlmLoading}
              onClick={handleLoadBrowserLlm}
            >
              {browserLlmLoading ? "Loading model..." : "Load SmolLM2-135M (~100 MB)"}
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              disabled={browserLlmLoading || !results || results.length === 0}
              onClick={handleSummarizeInBrowser}
            >
              {browserLlmLoading ? "Summarizing..." : "Summarize with SmolLM2-135M"}
            </button>
          )}
        </div>

        {browserLlmStatus && (
          <p className="field-hint" style={{ marginBottom: "12px" }}>
            In-browser AI: <strong>{browserLlmStatus}</strong> (runs locally via Transformers.js;
            zero bytes uploaded).
          </p>
        )}

        {browserSummary && (
          <div className="info-box" style={{ marginBottom: "16px" }}>
            <div className="section-header" style={{ marginBottom: "8px" }}>
              <h2 className="detail-heading">In-browser summary</h2>
              <span className="epistemic-tag">
                in-browser:SmolLM2-135M-Instruct · AI_INTERPRETATION
              </span>
            </div>
            <p className="prose">{browserSummary}</p>
            <p className="field-hint" style={{ marginTop: "6px" }}>
              Small 135M model output is illustrative only and may omit nuance. Always verify
              against the grounded citations below.
            </p>
          </div>
        )}

        {synthError && <div className="error-banner">{synthError}</div>}

        {synthesis && (
          <div className="info-box" style={{ marginBottom: "16px" }}>
            <div className="section-header" style={{ marginBottom: "8px" }}>
              <h2 className="detail-heading">Grounded synthesis ({synthesis.status})</h2>
              <span className="epistemic-tag">
                {synthesis.provider} · {synthesis.epistemic_category}
              </span>
            </div>
            <p className="prose">{synthesis.report}</p>
            <p className="field-hint" style={{ marginTop: "6px" }}>
              Steps: {synthesis.steps_taken} · Cited:{" "}
              {synthesis.cited_ids.length > 0 ? synthesis.cited_ids.join(", ") : "none"} · Invalid
              citations rejected: {synthesis.invalid_citations.length}
            </p>
          </div>
        )}

        {results !== null && (
          <div className="info-box" data-testid="ai-results">
            <div className="section-header" style={{ marginBottom: "8px" }}>
              <h2 className="detail-heading">
                {results.length === 0
                  ? "Abstained: insufficient evidence within cutoff"
                  : `Grounded citations (${results.length})`}
              </h2>
              <span className="epistemic-tag">{retrievalEngine}</span>
            </div>
            {results.length === 0 ? (
              <p className="prose">
                No evidence items dated on or before <code>{cutoffDate || "any"}</code> matched your
                query. Future hindsight is strictly blocked.
              </p>
            ) : (
              <div className="data-grid-wrap">
                <table className="data-grid">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Date</th>
                      <th>Epistemic</th>
                      <th>Content</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => (
                      <tr key={`${r.id}-${r.date ?? "u"}`}>
                        <td>
                          <code>{r.id}</code>
                        </td>
                        <td>{r.date ?? "UNKNOWN"}</td>
                        <td>
                          <span className="epistemic-tag">{r.epistemic}</span>
                        </td>
                        <td>{r.text}</td>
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
