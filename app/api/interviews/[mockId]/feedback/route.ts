import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getAuthorizedInterview } from "@/lib/auth/interview-access";
import { getDb } from "@/lib/db";
import { UserAnswer } from "@/lib/db/schema";
import { parseStoredQuestions } from "@/lib/validations/interview";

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
    const feedbackList = await db
      .select({
        id: UserAnswer.id,
        questionIndex: UserAnswer.questionIndex,
        question: UserAnswer.question,
        correctAns: UserAnswer.correctAns,
        userAns: UserAnswer.userAns,
        feedback: UserAnswer.feedback,
        rating: UserAnswer.rating,
        score: UserAnswer.score,
        citations: UserAnswer.citations,
        createdAt: UserAnswer.createdAt,
        submittedAt: UserAnswer.submittedAt,
      })
      .from(UserAnswer)
      .where(eq(UserAnswer.mockIdRef, access.interview.mockId))
      .orderBy(asc(UserAnswer.questionIndex), asc(UserAnswer.id));

    const totalQuestions = parseStoredQuestions(
      access.interview.jsonMockResp
    ).length;

    const numericScores = feedbackList
      .map((item) => item.score ?? (item.rating ? parseFloat(item.rating) : NaN))
      .filter((n) => Number.isFinite(n));

    const averageRating =
      numericScores.length > 0
        ? Number(
            (
              numericScores.reduce((sum, score) => sum + score, 0) /
              numericScores.length
            ).toFixed(1)
          )
        : 0;

    return NextResponse.json({
      interview: {
        mockId: access.interview.mockId,
        jobPosition: access.interview.jobPosition,
        jobExperience: access.interview.jobExperience,
        createdAt: access.interview.createdAt,
      },
      feedbackList,
      summary: {
        averageRating,
        answeredCount: feedbackList.length,
        totalQuestions,
      },
    });
  } catch (error) {
    console.error("GET /api/interviews/[mockId]/feedback failed:", error);
    return NextResponse.json(
      { error: "Failed to load interview feedback" },
      { status: 500 }
    );
  }
}
