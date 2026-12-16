import "server-only";
import { getServerEnv } from "@/lib/env";

export const EMBEDDING_DIMENSIONS = 768;

const DEFAULT_EMBEDDING_MODEL = "gemini-embedding-2";
const EMBEDDING_FALLBACK_MODELS = [
  "gemini-embedding-2",
  "gemini-embedding-001",
  "gemini-embedding-2-preview",
];
const TRANSIENT_STATUS_CODES = new Set([429, 500, 502, 503, 504]);

export type EmbeddingTaskType = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

export interface EmbeddingResult {
  values: number[];
  model: string;
}

export function normalizeL2(vector: number[]): number[] {
  let normSq = 0;
  for (const val of vector) {
    normSq += val * val;
  }
  const norm = Math.sqrt(normSq);
  if (norm === 0) return vector;
  return vector.map((val) => val / norm);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestSingleEmbedding(params: {
  apiKey: string;
  model: string;
  text: string;
  taskType: EmbeddingTaskType;
  title?: string;
}): Promise<number[]> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${params.model}:embedContent?key=${encodeURIComponent(
    params.apiKey
  )}`;

  const body: Record<string, unknown> = {
    content: { parts: [{ text: params.text }] },
    taskType: params.taskType,
    outputDimensionality: EMBEDDING_DIMENSIONS,
  };

  if (params.title && params.taskType === "RETRIEVAL_DOCUMENT") {
    body.title = params.title.slice(0, 200);
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    const error = new Error(
      `Gemini embedding error (${response.status}): ${errText.slice(0, 240)}`
    ) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }

  const json = (await response.json()) as {
    embedding?: { values?: number[] };
  };
  const values = json.embedding?.values;

  if (!Array.isArray(values) || values.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Expected ${EMBEDDING_DIMENSIONS}-dim embedding, received ${
        Array.isArray(values) ? values.length : "none"
      }`
    );
  }

  return normalizeL2(values);
}

export async function embedText(
  text: string,
  options: {
    taskType: EmbeddingTaskType;
    title?: string;
    preferredModel?: string;
  }
): Promise<EmbeddingResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("Cannot embed empty text");
  }

  const { geminiApiKey } = getServerEnv();
  const candidates = Array.from(
    new Set([
      options.preferredModel ||
        process.env.GEMINI_EMBEDDING_MODEL ||
        DEFAULT_EMBEDDING_MODEL,
      ...EMBEDDING_FALLBACK_MODELS,
    ])
  );

  let lastError: Error | null = null;

  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    const maxAttempts = i === candidates.length - 1 ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const values = await requestSingleEmbedding({
          apiKey: geminiApiKey,
          model,
          text: trimmed,
          taskType: options.taskType,
          title: options.title,
        });
        return { values, model };
      } catch (err) {
        const status = (err as { status?: number }).status;
        lastError = err instanceof Error ? err : new Error(String(err));

        if (status && (TRANSIENT_STATUS_CODES.has(status) || status === 404)) {
          if (attempt < maxAttempts - 1) {
            await sleep(400 * (attempt + 1));
            continue;
          }
          break;
        }
        throw lastError;
      }
    }
  }

  throw lastError ?? new Error("Failed to generate embedding");
}

export async function embedDocumentChunks(
  chunks: Array<{ content: string; sectionTitle?: string | null }>,
  docTitle: string,
  concurrency = 4
): Promise<{ embeddings: number[][]; model: string }> {
  if (chunks.length === 0) {
    return { embeddings: [], model: DEFAULT_EMBEDDING_MODEL };
  }

  const embeddings: number[][] = new Array(chunks.length);
  let resolvedModel = DEFAULT_EMBEDDING_MODEL;

  for (let i = 0; i < chunks.length; i += concurrency) {
    const batch = chunks.slice(i, i + concurrency);
    const results = await Promise.all(
      batch.map((chunk) => {
        const contextualText = chunk.sectionTitle
          ? `${chunk.sectionTitle}\n${chunk.content}`
          : chunk.content;
        return embedText(contextualText, {
          taskType: "RETRIEVAL_DOCUMENT",
          title: docTitle,
        });
      })
    );

    results.forEach((res, offset) => {
      embeddings[i + offset] = res.values;
      resolvedModel = res.model;
    });
  }

  return { embeddings, model: resolvedModel };
}
