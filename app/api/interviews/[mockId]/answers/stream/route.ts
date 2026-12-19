import { NextResponse } from "next/server";
import { AiServiceUnavailableError } from "@/lib/ai/gemini";
import { getAuthorizedInterview } from "@/lib/auth/interview-access";
import {
  evaluateAndSaveAnswer,
  type EvaluationStage,
} from "@/lib/rag/evaluate-and-save";
import { enforceUserRateLimit } from "@/lib/security/http-rate-limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { submitAnswerInputSchema } from "@/lib/validations/interview";

export const maxDuration = 60;

const STAGE_MESSAGES: Record<EvaluationStage, string> = {
  retrieving_context: "Retrieving grounded RAG sources...",
  evaluating_rubric: "Scoring 4-dimension rubric & crafting probe...",
  saving_result: "Saving evaluation...",
};

function encodeSseEvent(event: string, data: unknown): Uint8Array {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  return new TextEncoder().encode(payload);
}

export async function POST(
  request: Request,
  context: { params: { mockId: string } }
) {
  const access = await getAuthorizedInterview(context.params.mockId);
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const limited = await enforceUserRateLimit(
    access.userId,
    RATE_LIMITS.evaluateAnswer
  );
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const parsed = submitAnswerInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid answer payload",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const result = await evaluateAndSaveAnswer({
          access,
          questionIndex: parsed.data.questionIndex,
          userAns: parsed.data.userAns,
          onStage(stage) {
            controller.enqueue(
              encodeSseEvent("stage", {
                stage,
                message: STAGE_MESSAGES[stage],
              })
            );
          },
        });

        controller.enqueue(encodeSseEvent("complete", result));
      } catch (error) {
        console.error(
          "POST /api/interviews/[mockId]/answers/stream failed:",
          error
        );
        const status =
          error instanceof AiServiceUnavailableError
            ? error.status
            : error instanceof RangeError
              ? 400
              : 500;
        const message =
          error instanceof Error
            ? error.message
            : "Failed to evaluate and save your answer.";
        controller.enqueue(encodeSseEvent("error", { error: message, status }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
