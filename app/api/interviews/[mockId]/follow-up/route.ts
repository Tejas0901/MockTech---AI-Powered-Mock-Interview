import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import {
  AiServiceUnavailableError,
  evaluateFollowUpAnswer,
} from "@/lib/ai/gemini";
import { getAuthorizedInterview } from "@/lib/auth/interview-access";
import { getDb } from "@/lib/db";
import { UserAnswer, type AdaptiveFollowUp } from "@/lib/db/schema";
import { recordAiTelemetry } from "@/lib/observability/telemetry";
import {
  getAttachedInterviewDocIds,
  retrieveMultiSourceInterviewContext,
} from "@/lib/rag/interview-rag";
import { inspectPromptSafety } from "@/lib/security/guardrails";
import { enforceUserRateLimit } from "@/lib/security/http-rate-limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { submitFollowUpInputSchema } from "@/lib/validations/interview";

export const maxDuration = 60;

export async function POST(
  request: Request,
  context: { params: { mockId: string } }
) {
  try {
    const access = await getAuthorizedInterview(context.params.mockId);
    if (!access.ok) {
      return NextResponse.json(
        { error: access.error },
        { status: access.status }
      );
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

    const parsed = submitFollowUpInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid follow-up answer",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const existingRows = await db
      .select()
      .from(UserAnswer)
      .where(
        and(
          eq(UserAnswer.mockIdRef, access.interview.mockId),
          eq(UserAnswer.questionIndex, parsed.data.questionIndex)
        )
      )
      .limit(1);

    const answerRow = existingRows[0];
    if (!answerRow || !answerRow.followUp?.question) {
      return NextResponse.json(
        { error: "No follow-up question exists for this question yet." },
        { status: 404 }
      );
    }

    const attachedDocIds = await getAttachedInterviewDocIds(
      access.interview.mockId
    );
    const ragContext = await retrieveMultiSourceInterviewContext({
      userId: access.userId,
      query: `${answerRow.followUp.question}\n${parsed.data.userAns.slice(0, 300)}`,
      attachedDocIds,
      topKAttached: 2,
      topKGlobal: 2,
    });

    const safetyReport = inspectPromptSafety(parsed.data.userAns);
    const evalResult = await evaluateFollowUpAnswer({
      jobPosition: access.interview.jobPosition,
      jobExperience: access.interview.jobExperience,
      originalQuestion: answerRow.question,
      initialAnswer: answerRow.userAns ?? "",
      followUpQuestion: answerRow.followUp.question,
      followUpAnswer: parsed.data.userAns,
      retrievedContexts: ragContext.promptContexts,
    });

    await recordAiTelemetry({
      userId: access.userId,
      operation: "evaluate_followup",
      model: evalResult.model,
      status: "success",
      latencyMs: evalResult.latencyMs,
      usage: evalResult.usage,
      ragChunksUsed: ragContext.citations.length,
      mockIdRef: access.interview.mockId,
      metadata: safetyReport.flagged
        ? { injectionSignals: safetyReport.signals }
        : null,
    });

    const initialScore =
      answerRow.score ??
      (answerRow.rating ? parseInt(answerRow.rating, 10) || 5 : 5);
    const updatedOverall =
      evalResult.data.score > initialScore
        ? Math.min(
            10,
            Math.round(initialScore * 0.7 + evalResult.data.score * 0.3)
          )
        : initialScore;

    const updatedFollowUp: AdaptiveFollowUp = {
      ...answerRow.followUp,
      userAns: parsed.data.userAns,
      feedback: evalResult.data.feedback,
      score: evalResult.data.score,
      answeredAt: new Date().toISOString(),
    };

    const [updated] = await db
      .update(UserAnswer)
      .set({
        followUp: updatedFollowUp,
        score: updatedOverall,
        rating: String(updatedOverall),
      })
      .where(eq(UserAnswer.id, answerRow.id))
      .returning({
        id: UserAnswer.id,
        questionIndex: UserAnswer.questionIndex,
        question: UserAnswer.question,
        userAns: UserAnswer.userAns,
        feedback: UserAnswer.feedback,
        rating: UserAnswer.rating,
        score: UserAnswer.score,
        citations: UserAnswer.citations,
        rubricBreakdown: UserAnswer.rubricBreakdown,
        followUp: UserAnswer.followUp,
        submittedAt: UserAnswer.submittedAt,
      });

    return NextResponse.json({
      answer: updated,
      meta: {
        model: evalResult.model,
        latencyMs: evalResult.latencyMs,
        usage: evalResult.usage,
      },
    });
  } catch (error) {
    console.error("POST /api/interviews/[mockId]/follow-up failed:", error);
    if (error instanceof AiServiceUnavailableError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to evaluate follow-up answer. Please try again." },
      { status: 500 }
    );
  }
}
