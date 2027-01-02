import { useEffect, useState } from "react";
import { ProgressBar } from "../../components/ProgressBar";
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

const EXAMPLE_QUERIES = ["token", "cache", "session", "report"];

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
  const [browserLlmPercent, setBrowserLlmPercent] = useState<number | null>(null);
  const [browserLlmLoading, setBrowserLlmLoading] = useState<boolean>(false);
  const [browserSummary, setBrowserSummary] = useState<string | null>(null);
  const [useHybrid, setUseHybrid] = useState<boolean>(false);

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

  const buildPayloadItems = () => [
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

  const handleSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? query).trim();
    if (overrideQuery !== undefined) setQuery(overrideQuery);
    setBrowserSummary(null);
    if (!engineConnected || !engineUrl || !engineToken || !q) {
      runOfflineFilter(q);
      return;
    }
    setLoading(true);
    try {
      const resp = await retrieveAiEvidence(engineUrl, engineToken, {
        query: q,
        cutoff_date: cutoffDate || undefined,
        repository_id: bundle.repository_id,
        use_hybrid: useHybrid,
        items: buildPayloadItems(),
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
      const res = await synthesizeAiReport(engineUrl, engineToken, {
        query: q,
        repository_id: bundle.repository_id,
        cutoff_date: cutoffDate || undefined,
        model: selectedModel || undefined,
        items: buildPayloadItems(),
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
    setBrowserLlmPercent(null);
    setBrowserLlmLoading(true);
    try {
      await loadBrowserLlm((status, percent) => {
        setBrowserLlmStatus(status);
        if (typeof percent === "number") setBrowserLlmPercent(percent);
      });
      setBrowserLlmReady(true);
    } catch (err) {
      setSynthError(
        err instanceof Error ? err.message : "Failed to load SmolLM2-135M in browser."
      );
      setBrowserLlmStatus(null);
      setBrowserLlmPercent(null);
    } finally {
      setBrowserLlmLoading(false);
    }
  };

  const handleSummarizeInBrowser = async () => {
    if (!results || results.length === 0) return;
    setSynthError(null);
    setBrowserSummary(null);
    setBrowserLlmPercent(null);
    setBrowserLlmLoading(true);
    try {
      const lines = results.map((r) => {
        const cleanText = r.text
          .replace(
            /^(CANDIDATE_FIX_COMMIT|CANDIDATE_INTRODUCTION|COMMIT_RECORDED|DISCOVERY|REPAIR):\s*/i,
            ""
          )
          .replace(/^[0-9a-f]{7,40}:\s*/i, "")
          .trim();
        return r.date ? `On ${r.date}: ${cleanText}` : cleanText;
      });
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
            Search historical evidence strictly as of a cutoff date, with zero cloud APIs. AI can
            summarize citations you retrieve, but can never invent dates or approve experiments.
          </p>
        </div>
      </div>

      <div className="workspace-body" style={{ maxWidth: "1040px" }}>
        {engineConnected && (
          <div className="info-box" style={{ marginBottom: "18px" }}>
            <div className="section-header" style={{ marginBottom: 0, gap: "10px" }}>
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

        <section className="quickstart-card" style={{ marginBottom: "20px" }}>
          <h2 className="quickstart-card-title">
            Search historical evidence (cutoff-filtered, instant)
          </h2>
          <p className="quickstart-card-desc">
            Anything dated <strong>after</strong> your cutoff date (or missing a date) is blocked
            so future bug reports and fixes cannot leak backwards into history.
          </p>

          <div className="form-grid">
            <label className="field">
              <span className="field-label">Investigation query</span>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. token, cache, session, report"
              />
            </label>
            <label className="field">
              <span className="field-label">Historical knowledge cutoff date</span>
              <input
                type="date"
                value={cutoffDate}
                onChange={(e) => setCutoffDate(e.target.value)}
              />
              <span className="field-hint">
                Try <code>2024-06-01</code> to see BugRewind abstain when no past evidence exists.
              </span>
            </label>
          </div>

          <div
            className="btn-row"
            style={{ marginBottom: "14px", alignItems: "center", gap: "8px" }}
          >
            <span className="field-hint" style={{ marginRight: "2px" }}>
              Try:
            </span>
            {EXAMPLE_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                className="btn"
                style={{ height: "26px", fontSize: "12px", padding: "0 10px" }}
                onClick={() => handleSearch(sample)}
              >
                {sample}
              </button>
            ))}
          </div>

          {engineConnected && (
            <label className="checkbox-row" style={{ marginBottom: "12px" }}>
              <input
                type="checkbox"
                checked={useHybrid}
                onChange={(e) => setUseHybrid(e.target.checked)}
              />
              <span>
                Use hybrid RRF retrieval (SQLite FTS5 +{" "}
                {ollama?.embeddings_available
                  ? `local ${ollama.embeddings_model ?? "all-MiniLM-L6-v2"}`
                  : "nonsemantic hash fallback until uv sync --extra embeddings"}
                )
              </span>
            </label>
          )}

          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={loading}
              onClick={() => handleSearch()}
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
          </div>
          {loading && (
            <ProgressBar
              label={
                selectedModel
                  ? `Generating grounded synthesis with ${selectedModel}...`
                  : "Retrieving and validating historical evidence..."
              }
              note="Cutoff filtering blocks all evidence dated after your selected date."
            />
          )}
        </section>

        {synthError && (
          <div className="error-banner" style={{ marginBottom: "16px" }}>
            {synthError}
          </div>
        )}

        {browserSummary && (
          <div className="quickstart-card" style={{ marginBottom: "18px" }}>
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

        {synthesis && (
          <div className="quickstart-card" style={{ marginBottom: "18px" }}>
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
          <div className="quickstart-card" data-testid="ai-results" style={{ marginBottom: "20px" }}>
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

        <div className="quickstart-grid">
          <section className="quickstart-card">
            <h2 className="quickstart-card-title">
              What is SmolLM2-135M? (optional in-browser AI)
            </h2>
            <p className="quickstart-card-desc">
              <strong>SmolLM2-135M-Instruct</strong> is a tiny open-source language model from
              Hugging Face (135 million parameters) that runs <strong>100% inside your browser</strong>{" "}
              via Transformers.js. Nothing leaves your device and no API key is required.
            </p>
            <dl className="summary-strip" style={{ marginBottom: "14px" }}>
              <div className="summary-item">
                <dt>Download</dt>
                <dd>~100 MB (cached once)</dd>
              </div>
              <div className="summary-item">
                <dt>Privacy</dt>
                <dd>Zero data uploaded</dd>
              </div>
              <div className="summary-item">
                <dt>Accuracy</dt>
                <dd>Short summaries only</dd>
              </div>
            </dl>
            <p className="field-hint" style={{ marginBottom: "14px" }}>
              <strong>Why download it?</strong> Only if you want a plain-English 2-sentence summary
              of retrieved evidence right here on GitHub Pages without installing Ollama. You can
              skip it completely and still search all evidence instantly.
            </p>
            <div className="btn-row" style={{ marginTop: "auto" }}>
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
                  className="btn btn-primary"
                  disabled={browserLlmLoading || !results || results.length === 0}
                  onClick={handleSummarizeInBrowser}
                >
                  {browserLlmLoading ? "Summarizing..." : "Summarize retrieved evidence"}
                </button>
              )}
            </div>
            {browserLlmLoading && (
              <ProgressBar
                label={
                  browserLlmReady
                    ? "Generating plain-English summary with SmolLM2-135M..."
                    : browserLlmStatus || "Downloading SmolLM2-135M (~100 MB, cached once)..."
                }
                percent={browserLlmReady ? null : browserLlmPercent}
                note={
                  browserLlmReady
                    ? "Runs 100% locally in your browser CPU/WebGPU. Nothing is uploaded."
                    : "Cached by your browser after the first download."
                }
                testId="browser-llm-progress"
              />
            )}
            {browserLlmStatus && (
              <p className="field-hint" style={{ marginTop: "10px" }}>
                Status: <strong>{browserLlmStatus}</strong>
              </p>
            )}
          </section>

          <section className="quickstart-card">
            <h2 className="quickstart-card-title">
              3 ways to use this workspace (and stay grounded)
            </h2>
            <ol className="docs-steps">
              <li>
                <strong>Instant offline search (0 MB):</strong> Deterministic cutoff-filtered
                matching. Always works on GitHub Pages with zero downloads.
              </li>
              <li>
                <strong>In-browser SmolLM2-135M (~100 MB, opt-in):</strong> Writes a brief summary
                strictly from the citations returned above. Faster on desktop WebGPU; slower on
                phones.
              </li>
              <li>
                <strong>Connected local engine (Ollama + LangGraph):</strong> Run{" "}
                <code>bugrewind serve</code> to unlock SQLite FTS5 retrieval, LangGraph citation
                validation, and your own larger Ollama models.
              </li>
            </ol>
            <p className="field-hint" style={{ marginTop: "auto" }}>
              All AI summaries are labeled <code>AI_INTERPRETATION</code>. Only verified Docker
              executions count as <code>EXPERIMENTAL_FINDING</code>, and AI can never approve
              experiments.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
