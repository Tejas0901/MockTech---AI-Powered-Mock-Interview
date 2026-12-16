import "server-only";
import { generateTextWithFallback } from "@/lib/ai/gemini";

export const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_AUDIO_MIME_PREFIXES = [
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/aac",
];

export function normalizeAudioMimeType(rawMime: string): string | null {
  const base = rawMime.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!ALLOWED_AUDIO_MIME_PREFIXES.includes(base)) {
    return null;
  }
  return base === "audio/mp3" ? "audio/mpeg" : base;
}

export async function transcribeAudioFile(
  file: File,
  contextHint?: string
): Promise<{
  transcript: string;
  model: string;
  latencyMs: number;
}> {
  if (file.size === 0) {
    throw new Error("Recorded audio is empty.");
  }
  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error("Audio recording exceeds the 10 MB limit.");
  }

  const mimeType = normalizeAudioMimeType(file.type || "audio/webm");
  if (!mimeType) {
    throw new Error(`Unsupported audio format: ${file.type || "unknown"}`);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64Audio = buffer.toString("base64");

  const systemInstruction = [
    "You are a precise speech-to-text transcriber for technical software engineering interviews.",
    "Transcribe the spoken audio verbatim into clean punctuation without adding commentary, timestamps, or labels.",
    "Preserve technical terms accurately (e.g., PostgreSQL, pgvector, Redis, Kubernetes, Next.js, TypeScript, OAuth, idempotency, microservices, RRF).",
    "If the audio contains only silence or unintelligible noise, return an empty string.",
  ].join(" ");

  const promptText = contextHint
    ? `Transcribe this candidate interview answer accurately. Context topic: ${contextHint.slice(0, 200)}`
    : "Transcribe this candidate interview answer accurately.";

  const result = await generateTextWithFallback({
    systemInstruction,
    contents: [
      {
        inlineData: {
          mimeType,
          data: base64Audio,
        },
      },
      promptText,
    ],
    temperature: 0.1,
  });

  return {
    transcript: result.data.trim(),
    model: result.model,
    latencyMs: result.latencyMs,
  };
}
