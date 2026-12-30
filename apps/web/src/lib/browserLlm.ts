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
  onProgress?: (status: string, percent?: number) => void
): Promise<void> {
  if (cachedGenerator) {
    onProgress?.("Ready (already loaded in browser)", 100);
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
        const pct = Math.round(info.progress);
        onProgress?.(`Downloading model... ${pct}%`, pct);
      }
    },
  });
  onProgress?.("Ready (in-browser)", 100);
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
          "You explain software commit history in plain English. Write 1 or 2 short, clear sentences summarizing ONLY the facts below. Do not output IDs, codes, brackets, or commit hashes. Never invent dates or causes.",
      },
      {
        role: "user",
        content: `Topic: ${query}\n\nCommits:\n${context}\n\nPlain-English summary (1-2 sentences):`,
      },
    ],
    { max_new_tokens: 80, do_sample: false }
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
