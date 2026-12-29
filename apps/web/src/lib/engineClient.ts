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

  let resp: Response;
  try {
    resp = await fetch(`${baseUrl.replace(/\/$/, "")}/capabilities`, {
      headers: {
        Authorization: `Bearer ${bearerToken.trim()}`,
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
    throw new Error(`Engine returned HTTP ${resp.status}.`);
  }
  return (await resp.json()) as EngineCapabilities;
}
