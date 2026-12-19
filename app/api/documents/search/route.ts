import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { recordAiTelemetry } from "@/lib/observability/telemetry";
import { retrieveHybridContext } from "@/lib/rag/retriever";
import { enforceUserRateLimit } from "@/lib/security/http-rate-limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { searchKnowledgeInputSchema } from "@/lib/validations/interview";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = user.id;

    const limited = await enforceUserRateLimit(
      userId,
      RATE_LIMITS.searchKnowledge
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

    const parsed = searchKnowledgeInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid search query",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const startedAt = Date.now();
    const response = await retrieveHybridContext({
      query: parsed.data.query,
      userId,
      docTypes: parsed.data.docTypes,
      docIds: parsed.data.docIds,
      topK: parsed.data.topK,
    });

    await recordAiTelemetry({
      userId,
      operation: "hybrid_search",
      model: response.embeddingModel,
      status: "success",
      latencyMs: Date.now() - startedAt,
      ragChunksUsed: response.results.length,
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error("POST /api/documents/search failed:", error);
    return NextResponse.json(
      { error: "Failed to search knowledge base" },
      { status: 500 }
    );
  }
}
