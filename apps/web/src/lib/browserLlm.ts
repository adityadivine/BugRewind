/**
 * Strictly opt-in in-browser tiny LLM helper (SmolLM2-135M-Instruct via Transformers.js).
 * Zero bytes are downloaded on page load; runtime & weights fetch only when user clicks Load.
 */

const MODEL_ID = "HuggingFaceTB/SmolLM2-135M-Instruct";
const TRANSFORMERS_CDN_URL =
  "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js";

type TextGenPipeline = (
  messages: Array<{ role: "system" | "user"; content: string }>,
  options?: { max_new_tokens?: number; do_sample?: boolean }
) => Promise<Array<{ generated_text: string | Array<{ role: string; content: string }> }>>;

let cachedGenerator: TextGenPipeline | null = null;

export function getBrowserLlmModelId(): string {
  return MODEL_ID;
}

export function isBrowserLlmLoaded(): boolean {
  return cachedGenerator !== null;
}

export async function loadBrowserLlm(
  onProgress?: (status: string) => void
): Promise<void> {
  if (cachedGenerator) {
    onProgress?.("Ready (already loaded in browser)");
    return;
  }
  onProgress?.("Loading Transformers.js runtime...");
  const mod = (await import(/* @vite-ignore */ TRANSFORMERS_CDN_URL)) as {
    pipeline: (
      task: string,
      model: string,
      opts?: { dtype?: string; progress_callback?: (info: { status?: string; progress?: number }) => void }
    ) => Promise<TextGenPipeline>;
  };

  onProgress?.("Downloading SmolLM2-135M-Instruct (~100 MB, cached in browser)...");
  cachedGenerator = await mod.pipeline("text-generation", MODEL_ID, {
    dtype: "q4",
    progress_callback: (info) => {
      if (typeof info.progress === "number") {
        onProgress?.(`Downloading model... ${Math.round(info.progress)}%`);
      }
    },
  });
  onProgress?.("Ready (in-browser)");
}

export async function summarizeWithBrowserLlm(
  query: string,
  evidenceLines: string[]
): Promise<string> {
  if (!cachedGenerator) {
    throw new Error("Load SmolLM2-135M first before summarizing.");
  }
  if (evidenceLines.length === 0) {
    return "Insufficient evidence within the selected cutoff date to generate a summary.";
  }

  const context = evidenceLines.slice(0, 6).join("\n");
  const out = await cachedGenerator(
    [
      {
        role: "system",
        content:
          "You are BugRewind's grounded assistant. Summarize ONLY the provided evidence in 2 short sentences. Never invent dates, commits, or root causes.",
      },
      {
        role: "user",
        content: `Query: ${query}\n\nEvidence:\n${context}\n\nShort grounded summary:`,
      },
    ],
    { max_new_tokens: 96, do_sample: false }
  );

  const generated = out?.[0]?.generated_text;
  if (Array.isArray(generated)) {
    const last = generated[generated.length - 1];
    return (last?.content ?? "").trim() || "(empty model output)";
  }
  if (typeof generated === "string") {
    return generated.trim() || "(empty model output)";
  }
  return "(empty model output)";
}
