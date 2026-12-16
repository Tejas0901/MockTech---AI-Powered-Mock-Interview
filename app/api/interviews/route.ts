import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  AiServiceUnavailableError,
  generateInterviewQuestions,
} from "@/lib/ai/gemini";
import {
  getCurrentUserEmails,
  listAuthorizedInterviews,
} from "@/lib/auth/interview-access";
import { getDb } from "@/lib/db";
import { MockInterview } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env";
import {
  createInterviewInputSchema,
  formatLegacyDate,
  parseStoredQuestions,
} from "@/lib/validations/interview";

export async function GET() {
  try {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rows = await listAuthorizedInterviews(userId);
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
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    const { primaryEmail } = await getCurrentUserEmails();
    const createdBy = primaryEmail ?? userId;
    const questionCount =
      parsed.data.questionCount ?? env.interviewQuestionCount;

    const aiResult = await generateInterviewQuestions({
      jobPosition: parsed.data.jobPosition,
      jobDesc: parsed.data.jobDesc,
      jobExperience: parsed.data.jobExperience,
      questionCount,
    });

    const db = getDb();
    const mockId = randomUUID();
    const now = new Date();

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
      })
      .returning({
        id: MockInterview.id,
        mockId: MockInterview.mockId,
        jobPosition: MockInterview.jobPosition,
        jobDesc: MockInterview.jobDesc,
        jobExperience: MockInterview.jobExperience,
        questionCount: MockInterview.questionCount,
        createdAt: MockInterview.createdAt,
      });

    return NextResponse.json(
      {
        mockId: created.mockId,
        interview: created,
        meta: {
          model: aiResult.model,
          latencyMs: aiResult.latencyMs,
          usage: aiResult.usage,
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
