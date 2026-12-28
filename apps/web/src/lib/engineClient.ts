export interface EngineCapabilities {
  version: string;
  isolation_runtime: string | null;
  isolation_ready: boolean;
  ai_required: boolean;
  shell_endpoints_enabled: boolean;
  loopback_only: boolean;
}

/**
 * Loopback-only client for the local BugRewind FastAPI engine.
 * Ephemeral bearer token is passed per call and never persisted to browser storage.
 */
export async function fetchEngineCapabilities(
  baseUrl: string,
  bearerToken: string
): Promise<EngineCapabilities> {
  const parsed = new URL(baseUrl);
  if (parsed.hostname !== "127.0.0.1" && parsed.hostname !== "localhost") {
    throw new Error("Engine connection restricted to loopback hosts (127.0.0.1 or localhost).");
  }
  const resp = await fetch(`${baseUrl.replace(/\/$/, "")}/capabilities`, {
    headers: {
      Authorization: `Bearer ${bearerToken.trim()}`,
    },
  });
  if (!resp.ok) {
    throw new Error(`Engine returned HTTP ${resp.status}.`);
  }
  return (await resp.json()) as EngineCapabilities;
}
