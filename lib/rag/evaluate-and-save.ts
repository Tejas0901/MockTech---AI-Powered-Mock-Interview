import "server-only";
import { and, eq, or } from "drizzle-orm";
import { evaluateInterviewAnswer } from "@/lib/ai/gemini";
import type { AuthorizedInterviewResult } from "@/lib/auth/interview-access";
import { getDb } from "@/lib/db";
import {
  UserAnswer,
  type AdaptiveFollowUp,
  type RubricBreakdown,
} from "@/lib/db/schema";
import { recordAiTelemetry } from "@/lib/observability/telemetry";
import {
  getAttachedInterviewDocIds,
  retrieveMultiSourceInterviewContext,
} from "@/lib/rag/interview-rag";
import { inspectPromptSafety } from "@/lib/security/guardrails";
import {
  formatLegacyDate,
  parseStoredQuestions,
} from "@/lib/validations/interview";

export type EvaluationStage =
  | "retrieving_context"
  | "evaluating_rubric"
  | "saving_result";

export async function evaluateAndSaveAnswer(params: {
  access: Extract<AuthorizedInterviewResult, { ok: true }>;
  questionIndex: number;
  userAns: string;
  onStage?: (stage: EvaluationStage) => void;
}) {
  const { access, questionIndex, userAns, onStage } = params;
  const questions = parseStoredQuestions(access.interview.jsonMockResp);
  const targetQuestion = questions[questionIndex];

  if (!targetQuestion) {
    throw new RangeError("Question index is out of range for this interview");
  }

  onStage?.("retrieving_context");
  const attachedDocIds = await getAttachedInterviewDocIds(
    access.interview.mockId
  );
  const ragContext = await retrieveMultiSourceInterviewContext({
    userId: access.userId,
    query: `${targetQuestion.question}\n${userAns.slice(0, 400)}`,
    attachedDocIds,
    topKAttached: 2,
    topKGlobal: 2,
  });

  onStage?.("evaluating_rubric");
  const safetyReport = inspectPromptSafety(userAns);
  const evalStartedAt = Date.now();
  let aiResult;
  try {
    aiResult = await evaluateInterviewAnswer({
      jobPosition: access.interview.jobPosition,
      jobExperience: access.interview.jobExperience,
      question: targetQuestion.question,
      referenceAnswer: targetQuestion.answer,
      userAnswer: userAns,
      retrievedContexts: ragContext.promptContexts,
    });
  } catch (err) {
    await recordAiTelemetry({
      userId: access.userId,
      operation: "evaluate_answer",
      model: "gemini-3.8-flash",
      status: "error",
      latencyMs: Date.now() - evalStartedAt,
      ragChunksUsed: ragContext.citations.length,
      mockIdRef: access.interview.mockId,
      metadata: safetyReport.flagged
        ? { injectionSignals: safetyReport.signals }
        : null,
      errorMessage: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }

  await recordAiTelemetry({
    userId: access.userId,
    operation: "evaluate_answer",
    model: aiResult.model,
    status: "success",
    latencyMs: aiResult.latencyMs,
    usage: aiResult.usage,
    ragChunksUsed: ragContext.citations.length,
    mockIdRef: access.interview.mockId,
    metadata: safetyReport.flagged
      ? { injectionSignals: safetyReport.signals }
      : null,
  });

  onStage?.("saving_result");
  const rubricBreakdown: RubricBreakdown = {
    technicalAccuracy: aiResult.data.technicalAccuracy,
    depthAndTradeoffs: aiResult.data.depthAndTradeoffs,
    clarityAndStructure: aiResult.data.clarityAndStructure,
    roleAlignment: aiResult.data.roleAlignment,
    evidenceQuotes: aiResult.data.evidenceQuotes ?? [],
    missedConcepts: aiResult.data.missedConcepts ?? [],
  };

  const followUp: AdaptiveFollowUp | null =
    aiResult.data.followUpQuestion && aiResult.data.followUpQuestion.trim()
      ? {
          question: aiResult.data.followUpQuestion.trim(),
          reason:
            aiResult.data.followUpReason?.trim() ||
            "Probing deeper into trade-offs and implementation specifics.",
          userAns: null,
          feedback: null,
          score: null,
          answeredAt: null,
        }
      : null;

  const db = getDb();
  const now = new Date();
  const existingRows = await db
    .select({ id: UserAnswer.id })
    .from(UserAnswer)
    .where(
      and(
        eq(UserAnswer.mockIdRef, access.interview.mockId),
        or(
          eq(UserAnswer.questionIndex, questionIndex),
          eq(UserAnswer.question, targetQuestion.question)
        )
      )
    )
    .limit(1);

  const payload = {
    mockIdRef: access.interview.mockId,
    userId: access.userId,
    questionIndex,
    question: targetQuestion.question,
    correctAns: targetQuestion.answer,
    userAns,
    feedback: aiResult.data.feedback,
    rating: String(aiResult.data.rating),
    score: aiResult.data.rating,
    userEmail: access.primaryEmail ?? access.interview.createdBy,
    createdAt: formatLegacyDate(now),
    submittedAt: now,
    citations: ragContext.citations,
    rubricBreakdown,
    followUp,
  };

  const returnShape = {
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
  };

  const [saved] = existingRows[0]
    ? await db
        .update(UserAnswer)
        .set(payload)
        .where(eq(UserAnswer.id, existingRows[0].id))
        .returning(returnShape)
    : await db.insert(UserAnswer).values(payload).returning(returnShape);

  return {
    answer: saved,
    meta: {
      model: aiResult.model,
      latencyMs: aiResult.latencyMs,
      usage: aiResult.usage,
      ragCitationsCount: ragContext.citations.length,
    },
  };
}
