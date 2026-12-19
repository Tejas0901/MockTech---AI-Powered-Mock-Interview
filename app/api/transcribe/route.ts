import { NextResponse } from "next/server";
import { AiServiceUnavailableError } from "@/lib/ai/gemini";
import { transcribeAudioFile } from "@/lib/ai/transcribe";
import { getSessionUser } from "@/lib/auth/session";
import { recordAiTelemetry } from "@/lib/observability/telemetry";
import { enforceUserRateLimit } from "@/lib/security/http-rate-limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = user.id;

    const limited = await enforceUserRateLimit(
      userId,
      RATE_LIMITS.transcribeAudio
    );
    if (limited) return limited;

    const contentType = request.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json(
        { error: "Expected multipart/form-data audio upload" },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const audio = formData.get("audio");
    const contextHint = formData.get("context");

    if (!(audio instanceof File)) {
      return NextResponse.json(
        { error: "Missing audio file" },
        { status: 400 }
      );
    }

    const result = await transcribeAudioFile(
      audio,
      typeof contextHint === "string" ? contextHint : undefined
    );

    await recordAiTelemetry({
      userId,
      operation: "transcribe_audio",
      model: result.model,
      status: "success",
      latencyMs: result.latencyMs,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/transcribe failed:", error);
    if (error instanceof AiServiceUnavailableError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    const message =
      error instanceof Error ? error.message : "Audio transcription failed";
    const isClientError =
      message.includes("empty") ||
      message.includes("exceeds") ||
      message.includes("Unsupported");

    return NextResponse.json(
      { error: message },
      { status: isClientError ? 400 : 500 }
    );
  }
}
