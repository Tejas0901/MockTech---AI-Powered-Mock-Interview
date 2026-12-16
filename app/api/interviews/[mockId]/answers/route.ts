import { NextResponse } from "next/server";
import { and, asc, eq, or } from "drizzle-orm";
import {
  AiServiceUnavailableError,
  evaluateInterviewAnswer,
} from "@/lib/ai/gemini";
import { getAuthorizedInterview } from "@/lib/auth/interview-access";
import { getDb } from "@/lib/db";
import { UserAnswer } from "@/lib/db/schema";
import {
  getAttachedInterviewDocIds,
  retrieveMultiSourceInterviewContext,
} from "@/lib/rag/interview-rag";
import {
  formatLegacyDate,
  parseStoredQuestions,
  submitAnswerInputSchema,
} from "@/lib/validations/interview";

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

    const questions = parseStoredQuestions(access.interview.jsonMockResp);
    const targetQuestion = questions[parsed.data.questionIndex];

    if (!targetQuestion) {
      return NextResponse.json(
        { error: "Question index is out of range for this interview" },
        { status: 400 }
      );
    }

    const attachedDocIds = await getAttachedInterviewDocIds(
      access.interview.mockId
    );
    const ragContext = await retrieveMultiSourceInterviewContext({
      userId: access.userId,
      query: `${targetQuestion.question}\n${parsed.data.userAns.slice(0, 400)}`,
      attachedDocIds,
      topKAttached: 2,
      topKGlobal: 2,
    });

    const aiResult = await evaluateInterviewAnswer({
      jobPosition: access.interview.jobPosition,
      jobExperience: access.interview.jobExperience,
      question: targetQuestion.question,
      referenceAnswer: targetQuestion.answer,
      userAnswer: parsed.data.userAns,
      retrievedContexts: ragContext.promptContexts,
    });

    const db = getDb();
    const now = new Date();
    const existingRows = await db
      .select({ id: UserAnswer.id })
      .from(UserAnswer)
      .where(
        and(
          eq(UserAnswer.mockIdRef, access.interview.mockId),
          or(
            eq(UserAnswer.questionIndex, parsed.data.questionIndex),
            eq(UserAnswer.question, targetQuestion.question)
          )
        )
      )
      .limit(1);

    const payload = {
      mockIdRef: access.interview.mockId,
      userId: access.userId,
      questionIndex: parsed.data.questionIndex,
      question: targetQuestion.question,
      correctAns: targetQuestion.answer,
      userAns: parsed.data.userAns,
      feedback: aiResult.data.feedback,
      rating: String(aiResult.data.rating),
      score: aiResult.data.rating,
      userEmail: access.primaryEmail ?? access.interview.createdBy,
      createdAt: formatLegacyDate(now),
      submittedAt: now,
      citations: ragContext.citations,
    };

    const [saved] = existingRows[0]
      ? await db
          .update(UserAnswer)
          .set(payload)
          .where(eq(UserAnswer.id, existingRows[0].id))
          .returning({
            id: UserAnswer.id,
            questionIndex: UserAnswer.questionIndex,
            question: UserAnswer.question,
            userAns: UserAnswer.userAns,
            feedback: UserAnswer.feedback,
            rating: UserAnswer.rating,
            score: UserAnswer.score,
            citations: UserAnswer.citations,
            submittedAt: UserAnswer.submittedAt,
          })
      : await db.insert(UserAnswer).values(payload).returning({
          id: UserAnswer.id,
          questionIndex: UserAnswer.questionIndex,
          question: UserAnswer.question,
          userAns: UserAnswer.userAns,
          feedback: UserAnswer.feedback,
          rating: UserAnswer.rating,
          score: UserAnswer.score,
          citations: UserAnswer.citations,
          submittedAt: UserAnswer.submittedAt,
        });

    return NextResponse.json({
      answer: saved,
      meta: {
        model: aiResult.model,
        latencyMs: aiResult.latencyMs,
        usage: aiResult.usage,
        ragCitationsCount: ragContext.citations.length,
      },
    });
  } catch (error) {
    console.error("POST /api/interviews/[mockId]/answers failed:", error);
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
