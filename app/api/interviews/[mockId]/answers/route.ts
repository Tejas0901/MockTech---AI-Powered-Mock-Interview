import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { AiServiceUnavailableError } from "@/lib/ai/gemini";
import { getAuthorizedInterview } from "@/lib/auth/interview-access";
import { getDb } from "@/lib/db";
import { UserAnswer } from "@/lib/db/schema";
import { evaluateAndSaveAnswer } from "@/lib/rag/evaluate-and-save";
import { enforceUserRateLimit } from "@/lib/security/http-rate-limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { submitAnswerInputSchema } from "@/lib/validations/interview";

export const maxDuration = 60;

export async function GET(
  _request: Request,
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

    const db = getDb();
    const answers = await db
      .select({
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
      })
      .from(UserAnswer)
      .where(eq(UserAnswer.mockIdRef, access.interview.mockId))
      .orderBy(asc(UserAnswer.questionIndex), asc(UserAnswer.id));

    return NextResponse.json({ answers });
  } catch (error) {
    console.error("GET /api/interviews/[mockId]/answers failed:", error);
    return NextResponse.json(
      { error: "Failed to load answers" },
      { status: 500 }
    );
  }
}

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

    const result = await evaluateAndSaveAnswer({
      access,
      questionIndex: parsed.data.questionIndex,
      userAns: parsed.data.userAns,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/interviews/[mockId]/answers failed:", error);
    if (error instanceof RangeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof AiServiceUnavailableError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to evaluate and save your answer. Please try again." },
      { status: 500 }
    );
  }
}
