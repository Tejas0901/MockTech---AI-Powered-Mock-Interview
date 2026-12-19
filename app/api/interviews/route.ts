import { randomUUID } from "crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
import {
  AiServiceUnavailableError,
  generateInterviewQuestions,
} from "@/lib/ai/gemini";
import { listAuthorizedInterviews } from "@/lib/auth/interview-access";
import { getSessionUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { InterviewDocument, MockInterview } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env";
import { recordAiTelemetry } from "@/lib/observability/telemetry";
import { ingestKnowledgeDocument } from "@/lib/rag/ingest";
import {
  retrieveMultiSourceInterviewContext,
  verifyAccessibleDocIds,
} from "@/lib/rag/interview-rag";
import { inspectPromptSafety } from "@/lib/security/guardrails";
import { enforceUserRateLimit } from "@/lib/security/http-rate-limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import {
  createInterviewInputSchema,
  formatLegacyDate,
  parseStoredQuestions,
} from "@/lib/validations/interview";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rows = await listAuthorizedInterviews(user.id);
    const interviews = rows.map((row) => ({
      id: row.id,
      mockId: row.mockId,
      jobPosition: row.jobPosition,
      jobDesc: row.jobDesc,
      jobExperience: row.jobExperience,
      createdAt: row.createdAt,
      createdTimestamp: row.createdTimestamp,
      questionCount:
        row.questionCount ?? parseStoredQuestions(row.jsonMockResp).length,
      ragContextMeta: row.ragContextMeta ?? null,
    }));

    return NextResponse.json({ interviews });
  } catch (error) {
    console.error("GET /api/interviews failed:", error);
    return NextResponse.json(
      { error: "Failed to load interviews" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = user.id;

    const limited = await enforceUserRateLimit(
      userId,
      RATE_LIMITS.createInterview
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

    const parsed = createInterviewInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid interview details",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const env = getServerEnv();
    const createdBy = user.email || userId;
    const questionCount =
      parsed.data.questionCount ?? env.interviewQuestionCount;

    const requestedDocIds = parsed.data.documentIds ?? [];
    const verifiedDocIds = await verifyAccessibleDocIds(userId, requestedDocIds);

    // Auto-index pasted resume text if supplied directly in the create modal.
    if (parsed.data.resumeText && parsed.data.resumeText.trim().length >= 20) {
      try {
        const ingestedResume = await ingestKnowledgeDocument({
          userId,
          isGlobal: false,
          docType: "resume",
          title: `${parsed.data.jobPosition} Candidate Resume`,
          content: parsed.data.resumeText,
        });
        if (!verifiedDocIds.includes(ingestedResume.document.docId)) {
          verifiedDocIds.push(ingestedResume.document.docId);
        }
      } catch (ingestError) {
        console.warn("[rag] Resume auto-ingest skipped:", ingestError);
      }
    }

    const ragContext = await retrieveMultiSourceInterviewContext({
      userId,
      query: `${parsed.data.jobPosition}\n${parsed.data.jobDesc}`,
      attachedDocIds: verifiedDocIds,
      topKAttached: 4,
      topKGlobal: 3,
    });

    const safetyReport = inspectPromptSafety(
      `${parsed.data.jobPosition}\n${parsed.data.jobDesc}\n${parsed.data.resumeText ?? ""}`
    );
    const aiStartedAt = Date.now();
    let aiResult;
    try {
      aiResult = await generateInterviewQuestions({
        jobPosition: parsed.data.jobPosition,
        jobDesc: parsed.data.jobDesc,
        jobExperience: parsed.data.jobExperience,
        questionCount,
        retrievedContexts: ragContext.promptContexts,
      });
    } catch (aiErr) {
      await recordAiTelemetry({
        userId,
        operation: "generate_questions",
        model: "gemini-3.8-flash",
        status: "error",
        latencyMs: Date.now() - aiStartedAt,
        ragChunksUsed: ragContext.promptContexts.length,
        metadata: safetyReport.flagged
          ? { injectionSignals: safetyReport.signals }
          : null,
        errorMessage: aiErr instanceof Error ? aiErr.message : String(aiErr),
      });
      throw aiErr;
    }

    const db = getDb();
    const mockId = randomUUID();

    await recordAiTelemetry({
      userId,
      operation: "generate_questions",
      model: aiResult.model,
      status: "success",
      latencyMs: aiResult.latencyMs,
      usage: aiResult.usage,
      ragChunksUsed: ragContext.promptContexts.length,
      mockIdRef: mockId,
      metadata: safetyReport.flagged
        ? { injectionSignals: safetyReport.signals }
        : null,
    });
    const now = new Date();
    const ragContextMeta = {
      attachedDocIds: verifiedDocIds,
      retrievedChunkCount: ragContext.promptContexts.length,
      embeddingModel: ragContext.embeddingModel,
    };

    const [created] = await db
      .insert(MockInterview)
      .values({
        mockId,
        userId,
        jsonMockResp: JSON.stringify(aiResult.data),
        jobPosition: parsed.data.jobPosition,
        jobDesc: parsed.data.jobDesc,
        jobExperience: String(parsed.data.jobExperience),
        questionCount: aiResult.data.length,
        createdBy,
        createdAt: formatLegacyDate(now),
        createdTimestamp: now,
        ragContextMeta,
      })
      .returning({
        id: MockInterview.id,
        mockId: MockInterview.mockId,
        jobPosition: MockInterview.jobPosition,
        jobDesc: MockInterview.jobDesc,
        jobExperience: MockInterview.jobExperience,
        questionCount: MockInterview.questionCount,
        createdAt: MockInterview.createdAt,
        ragContextMeta: MockInterview.ragContextMeta,
      });

    if (verifiedDocIds.length > 0) {
      await db
        .insert(InterviewDocument)
        .values(
          verifiedDocIds.map((docIdRef) => ({
            mockIdRef: mockId,
            docIdRef,
          }))
        )
        .onConflictDoNothing();
    }

    return NextResponse.json(
      {
        mockId: created.mockId,
        interview: created,
        meta: {
          model: aiResult.model,
          latencyMs: aiResult.latencyMs,
          usage: aiResult.usage,
          ragChunksUsed: ragContext.promptContexts.length,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/interviews failed:", error);
    if (error instanceof AiServiceUnavailableError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Couldn't generate the interview. Please try again." },
      { status: 500 }
    );
  }
}
