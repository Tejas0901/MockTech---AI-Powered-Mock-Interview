import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getAuthorizedInterview } from "@/lib/auth/interview-access";
import { getDb } from "@/lib/db";
import {
  InterviewDocument,
  KnowledgeDocument,
  MockInterview,
  UserAnswer,
} from "@/lib/db/schema";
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

    const questions = parseStoredQuestions(access.interview.jsonMockResp);
    const db = getDb();

    const [savedAnswers, attachedDocuments] = await Promise.all([
      db
        .select({
          id: UserAnswer.id,
          questionIndex: UserAnswer.questionIndex,
          question: UserAnswer.question,
          userAns: UserAnswer.userAns,
          rating: UserAnswer.rating,
          score: UserAnswer.score,
          feedback: UserAnswer.feedback,
          citations: UserAnswer.citations,
          rubricBreakdown: UserAnswer.rubricBreakdown,
          followUp: UserAnswer.followUp,
          submittedAt: UserAnswer.submittedAt,
        })
        .from(UserAnswer)
        .where(eq(UserAnswer.mockIdRef, access.interview.mockId))
        .orderBy(asc(UserAnswer.questionIndex), asc(UserAnswer.id)),
      db
        .select({
          docId: KnowledgeDocument.docId,
          title: KnowledgeDocument.title,
          docType: KnowledgeDocument.docType,
        })
        .from(InterviewDocument)
        .innerJoin(
          KnowledgeDocument,
          eq(InterviewDocument.docIdRef, KnowledgeDocument.docId)
        )
        .where(eq(InterviewDocument.mockIdRef, access.interview.mockId)),
    ]);

    return NextResponse.json({
      interview: {
        id: access.interview.id,
        mockId: access.interview.mockId,
        jobPosition: access.interview.jobPosition,
        jobDesc: access.interview.jobDesc,
        jobExperience: access.interview.jobExperience,
        createdAt: access.interview.createdAt,
        questionCount: questions.length,
        ragContextMeta: access.interview.ragContextMeta ?? null,
        attachedDocuments,
      },
      // Do not expose reference answers to the client during an active interview.
      questions: questions.map((q, index) => ({
        index,
        question: q.question,
        groundedIn: q.groundedIn ?? null,
      })),
      answers: savedAnswers,
    });
  } catch (error) {
    console.error("GET /api/interviews/[mockId] failed:", error);
    return NextResponse.json(
      { error: "Failed to load interview" },
      { status: 500 }
    );
  }
}

export async function DELETE(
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
    await db
      .delete(InterviewDocument)
      .where(eq(InterviewDocument.mockIdRef, access.interview.mockId));
    await db
      .delete(UserAnswer)
      .where(eq(UserAnswer.mockIdRef, access.interview.mockId));
    await db
      .delete(MockInterview)
      .where(eq(MockInterview.mockId, access.interview.mockId));

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/interviews/[mockId] failed:", error);
    return NextResponse.json(
      { error: "Failed to delete interview" },
      { status: 500 }
    );
  }
}
