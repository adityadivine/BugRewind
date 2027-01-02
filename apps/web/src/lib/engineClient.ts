export interface EngineCapabilities {
  version: string;
  isolation_runtime: string | null;
  isolation_ready: boolean;
  ai_required: boolean;
  shell_endpoints_enabled: boolean;
  loopback_only: boolean;
}

export interface RepositoryRecord {
  schema_version: string;
  repository_id: string;
  name: string;
  source_kind: string;
  origin_url: string | null;
  default_branch: string | null;
  head_commit: string | null;
  is_shallow: boolean;
  acquisition_timestamp: string;
  resolved_path?: string;
}

export interface RevisionRecord {
  sha: string;
  parents: string[];
  is_merge: boolean;
  author_name: string;
  author_email: string;
  author_timestamp: string;
  committer_timestamp: string;
  subject: string;
  body: string;
  tags: string[];
  issue_refs?: string[];
}

export interface HistoryScanResult {
  mode: string;
  ref: string;
  max_commits: number;
  truncated: boolean;
  revisions: RevisionRecord[];
  scan_digest: string;
}

function validateLoopbackUrl(baseUrl: string, bearerToken: string): string {
  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new Error("Invalid engine URL. Use http://127.0.0.1:8765 or http://localhost:8765.");
  }
  if (parsed.hostname !== "127.0.0.1" && parsed.hostname !== "localhost") {
    throw new Error("Engine connection restricted to loopback hosts (127.0.0.1 or localhost).");
  }
  if (!bearerToken.trim()) {
    throw new Error("Paste the ephemeral bearer token printed by bugrewind serve.");
  }
  return baseUrl.replace(/\/$/, "");
}

async function engineFetch<T>(
  baseUrl: string,
  bearerToken: string,
  path: string,
  init?: RequestInit
): Promise<T> {
  const origin = validateLoopbackUrl(baseUrl, bearerToken);
  let resp: Response;
  try {
    resp = await fetch(`${origin}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${bearerToken.trim()}`,
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new Error(
      "Could not reach local engine. Confirm `uv --directory engine run bugrewind serve --host 127.0.0.1` is running and that you opened the UI from http://localhost:5173 or http://127.0.0.1:5173 (not a blocked origin)."
    );
  }

  if (resp.status === 401) {
    throw new Error("Unauthorized (HTTP 401): check the ephemeral bearer token.");
  }
  if (resp.status === 403) {
    throw new Error(
      "Forbidden (HTTP 403): origin rejected. Open the UI from http://localhost:5173 or http://127.0.0.1:5173."
    );
  }
  if (!resp.ok) {
    let detail = `Engine returned HTTP ${resp.status}.`;
    try {
      const payload = (await resp.json()) as { detail?: string };
      if (payload.detail) detail = payload.detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }
  return (await resp.json()) as T;
}

/**
 * Loopback-only client for the local BugRewind FastAPI engine.
 * Ephemeral bearer token is passed per call and never persisted to browser storage.
 */
export async function fetchEngineCapabilities(
  baseUrl: string,
  bearerToken: string
): Promise<EngineCapabilities> {
  return engineFetch<EngineCapabilities>(baseUrl, bearerToken, "/capabilities");
}

export async function inspectLocalRepository(
  baseUrl: string,
  bearerToken: string,
  repoPath: string
): Promise<RepositoryRecord> {
  return engineFetch<RepositoryRecord>(baseUrl, bearerToken, "/repositories/inspect", {
    method: "POST",
    body: JSON.stringify({ path: repoPath.trim() }),
  });
}

export interface IntroductionCandidate {
  candidate_id: string;
  candidate_commit_sha: string;
  candidate_subject: string;
  candidate_date: string;
  szz_variant: string;
  blamed_line_count: number;
  blamed_files: string[];
  epistemic_category: string;
  caveats: string[];
  is_verified_root_cause: boolean;
}

export interface DiscoveredTest {
  file_path: string;
  symbol_name: string;
  framework: string;
  assertion_count: number;
  line_start: number;
}

export interface CommitAnalysisResult {
  repository_id: string;
  repository_name: string;
  commit_sha: string;
  subject: string;
  author: string;
  date: string;
  changed_files: string[];
  production_files: string[];
  test_files: string[];
  introduction_candidates: IntroductionCandidate[];
  discovered_tests: DiscoveredTest[];
}

export async function scanLocalHistory(
  baseUrl: string,
  bearerToken: string,
  repoPath: string,
  maxCommits = 50
): Promise<HistoryScanResult> {
  return engineFetch<HistoryScanResult>(baseUrl, bearerToken, "/history/scan", {
    method: "POST",
    body: JSON.stringify({ path: repoPath.trim(), max_commits: maxCommits, mode: "full" }),
  });
}

export async function analyzeLocalCommit(
  baseUrl: string,
  bearerToken: string,
  repoPath: string,
  commitSha: string
): Promise<CommitAnalysisResult> {
  return engineFetch<CommitAnalysisResult>(baseUrl, bearerToken, "/commits/analyze", {
    method: "POST",
    body: JSON.stringify({ path: repoPath.trim(), commit_sha: commitSha }),
  });
}

export interface ExperimentPlanResult {
  status: string;
  plan_digest: string;
  isolation_runtime: string | null;
  isolation_ready: boolean;
  spec: {
    repository_id: string;
    defect_id: string;
    test_label: string;
    target_revision: string;
    adaptation_mode: "EXACT" | "MECHANICAL_ADAPTATION" | "ASSISTED_ADAPTATION";
    network_policy: string;
    root_filesystem: string;
    container_user: string;
    human_approved: boolean;
  };
  command_preview: string[];
  epistemic_note: string;
}

export async function createExperimentPlan(
  baseUrl: string,
  bearerToken: string,
  payload: {
    repository_id: string;
    defect_id: string;
    test_label: string;
    target_revision: string;
    adaptation_mode: "EXACT" | "MECHANICAL_ADAPTATION" | "ASSISTED_ADAPTATION";
    human_approved: boolean;
  }
): Promise<ExperimentPlanResult> {
  return engineFetch<ExperimentPlanResult>(baseUrl, bearerToken, "/experiments/plan", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface ExperimentRunResult {
  status: string;
  plan_id: string;
  plan_digest: string;
  runtime: string;
  container_image: string;
  command: string[];
  source_revision: string;
  target_revision: string;
  test_file_path: string;
  exit_code: number | null;
  outcome: string;
  raw_output_digest: string;
  output_excerpt: string;
  epistemic_category: string;
  notes: string[];
}

export async function runTransplantedExperiment(
  baseUrl: string,
  bearerToken: string,
  payload: {
    path: string;
    repository_id: string;
    defect_id: string;
    test_file_path: string;
    source_revision: string;
    target_revision: string;
    adaptation_mode: "EXACT" | "MECHANICAL_ADAPTATION" | "ASSISTED_ADAPTATION";
    container_image?: string;
    human_approved: boolean;
  }
): Promise<ExperimentRunResult> {
  return engineFetch<ExperimentRunResult>(baseUrl, bearerToken, "/experiments/run", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface ExperimentSweepEntry extends ExperimentRunResult {
  revision_date: string | null;
}

export interface ExperimentSweepResult {
  status: string;
  repository_id: string;
  defect_id: string;
  test_file_path: string;
  source_revision: string;
  fix_date: string | null;
  earliest_failing_revision: string | null;
  earliest_failing_date: string | null;
  observed_span_days: number | null;
  tested_count: number;
  results: ExperimentSweepEntry[];
  epistemic_category: string;
  caveat: string;
}

export async function sweepTransplantedExperiment(
  baseUrl: string,
  bearerToken: string,
  payload: {
    path: string;
    repository_id: string;
    defect_id: string;
    test_file_path: string;
    source_revision: string;
    target_revisions: string[];
    adaptation_mode: "EXACT" | "MECHANICAL_ADAPTATION" | "ASSISTED_ADAPTATION";
    container_image?: string;
    human_approved: boolean;
  }
): Promise<ExperimentSweepResult> {
  return engineFetch<ExperimentSweepResult>(baseUrl, bearerToken, "/experiments/sweep", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface SweepProgressEvent {
  completed: number;
  total: number;
  revision: string;
  outcome: string;
}

export async function sweepTransplantedExperimentStream(
  baseUrl: string,
  bearerToken: string,
  payload: {
    path: string;
    repository_id: string;
    defect_id: string;
    test_file_path: string;
    source_revision: string;
    target_revisions: string[];
    adaptation_mode: "EXACT" | "MECHANICAL_ADAPTATION" | "ASSISTED_ADAPTATION";
    container_image?: string;
    human_approved: boolean;
  },
  onProgress?: (event: SweepProgressEvent) => void
): Promise<ExperimentSweepResult> {
  const origin = validateLoopbackUrl(baseUrl, bearerToken);
  const resp = await fetch(`${origin}/experiments/sweep/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${bearerToken.trim()}`,
    },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => "");
    throw new Error(errText || `Sweep stream failed (HTTP ${resp.status}).`);
  }
  const contentType = resp.headers.get("content-type") ?? "";
  if (contentType.includes("application/json") || !resp.body) {
    return (await resp.json()) as ExperimentSweepResult;
  }
  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: ExperimentSweepResult | null = null;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const evt = JSON.parse(trimmed) as
        | ({ type: "progress" } & SweepProgressEvent)
        | { type: "complete"; result: ExperimentSweepResult }
        | { type: "error"; detail: string };
      if (evt.type === "progress") {
        onProgress?.({
          completed: evt.completed,
          total: evt.total,
          revision: evt.revision,
          outcome: evt.outcome,
        });
      } else if (evt.type === "complete") {
        finalResult = evt.result;
      } else if (evt.type === "error") {
        throw new Error(evt.detail || "Sweep failed inside container.");
      }
    }
  }
  if (!finalResult) {
    throw new Error("Sweep stream ended before returning results.");
  }
  return finalResult;
}

export interface OllamaStatus {
  available: boolean;
  base_url: string;
  installed_models: string[];
  error: string | null;
  embeddings_available?: boolean;
  embeddings_model?: string;
  hybrid_available?: boolean;
}

export async function fetchAiStatus(baseUrl: string, bearerToken: string): Promise<OllamaStatus> {
  return engineFetch<OllamaStatus>(baseUrl, bearerToken, "/ai/status");
}

export interface AiChunkResult {
  chunk_id: string;
  evidence_id: string;
  repository_id: string;
  defect_id: string | null;
  source_timestamp: string | null;
  content: string;
  content_digest: string;
}

export async function retrieveAiEvidence(
  baseUrl: string,
  bearerToken: string,
  payload: {
    query: string;
    cutoff_date?: string;
    repository_id?: string;
    use_hybrid?: boolean;
    items: Array<{
      evidence_id: string;
      repository_id: string;
      defect_id?: string | null;
      source_timestamp?: string | null;
      content: string;
    }>;
  }
): Promise<{
  query: string;
  cutoff_date: string | null;
  engine: string;
  embedding_model?: string;
  is_semantic_embedding?: boolean;
  results: AiChunkResult[];
}> {
  return engineFetch(baseUrl, bearerToken, "/ai/retrieve", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface EngineJobRecord {
  job_id: string;
  kind: string;
  status: string;
  created_at: string;
  updated_at: string;
  cancel_requested: boolean;
}

export async function fetchEngineJobs(
  baseUrl: string,
  bearerToken: string
): Promise<EngineJobRecord[]> {
  return engineFetch<EngineJobRecord[]>(baseUrl, bearerToken, "/jobs");
}

export async function cancelEngineJob(
  baseUrl: string,
  bearerToken: string,
  jobId: string
): Promise<EngineJobRecord> {
  return engineFetch<EngineJobRecord>(
    baseUrl,
    bearerToken,
    `/jobs/${encodeURIComponent(jobId)}/cancel`,
    { method: "POST" }
  );
}

export async function fetchJobEvents(
  baseUrl: string,
  bearerToken: string,
  jobId: string
): Promise<string> {
  const origin = validateLoopbackUrl(baseUrl, bearerToken);
  const resp = await fetch(`${origin}/jobs/${encodeURIComponent(jobId)}/events`, {
    headers: { Authorization: `Bearer ${bearerToken.trim()}` },
  });
  if (!resp.ok) {
    throw new Error(`Could not load job events (HTTP ${resp.status}).`);
  }
  return resp.text();
}

export async function fetchEngineHealth(
  baseUrl: string
): Promise<{ status: string; version: string; tagline: string }> {
  const origin = baseUrl.replace(/\/$/, "");
  const resp = await fetch(`${origin}/health`);
  if (!resp.ok) {
    throw new Error(`Engine health check failed (HTTP ${resp.status}).`);
  }
  return resp.json() as Promise<{ status: string; version: string; tagline: string }>;
}

export interface AiSynthesisResult {
  status: string;
  report: string;
  cited_ids: string[];
  invalid_citations: string[];
  approval_required: boolean;
  steps_taken: number;
  provider: string;
  epistemic_category: string;
}

export async function synthesizeAiReport(
  baseUrl: string,
  bearerToken: string,
  payload: {
    query: string;
    repository_id: string;
    cutoff_date?: string;
    model?: string;
    items: Array<{
      evidence_id: string;
      repository_id: string;
      defect_id?: string | null;
      source_timestamp?: string | null;
      content: string;
    }>;
  }
): Promise<AiSynthesisResult> {
  return engineFetch<AiSynthesisResult>(baseUrl, bearerToken, "/ai/synthesize", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
