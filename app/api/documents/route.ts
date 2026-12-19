import { NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth/rbac";
import { getSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
import { desc, eq, or } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { KnowledgeDocument, type KnowledgeDocType } from "@/lib/db/schema";
import { recordAiTelemetry } from "@/lib/observability/telemetry";
import {
  ensureGlobalPrepKnowledgeSeeded,
  ingestKnowledgeDocument,
} from "@/lib/rag/ingest";
import { extractTextFromUploadedFile } from "@/lib/rag/pdf";
import { enforceUserRateLimit } from "@/lib/security/http-rate-limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import {
  createDocumentInputSchema,
  knowledgeDocTypeSchema,
} from "@/lib/validations/interview";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = user.id;

    // Seed built-in engineering prep knowledge base once if missing.
    try {
      await ensureGlobalPrepKnowledgeSeeded();
    } catch (seedError) {
      console.warn("[documents] Built-in KB seed skipped:", seedError);
    }

    const db = getDb();
    const documents = await db
      .select({
        id: KnowledgeDocument.id,
        docId: KnowledgeDocument.docId,
        docType: KnowledgeDocument.docType,
        title: KnowledgeDocument.title,
        sourceFilename: KnowledgeDocument.sourceFilename,
        isGlobal: KnowledgeDocument.isGlobal,
        rawTextLength: KnowledgeDocument.rawTextLength,
        chunkCount: KnowledgeDocument.chunkCount,
        createdAt: KnowledgeDocument.createdAt,
      })
      .from(KnowledgeDocument)
      .where(
        or(
          eq(KnowledgeDocument.userId, userId),
          eq(KnowledgeDocument.isGlobal, true)
        )
      )
      .orderBy(desc(KnowledgeDocument.isGlobal), desc(KnowledgeDocument.id));

    return NextResponse.json({ documents });
  } catch (error) {
    console.error("GET /api/documents failed:", error);
    return NextResponse.json(
      { error: "Failed to load knowledge documents" },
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

    const limited = await enforceUserRateLimit(userId, RATE_LIMITS.ingestDocument);
    if (limited) return limited;

    const contentType = request.headers.get("content-type") || "";
    let docType: KnowledgeDocType;
    let title: string;
    let content: string;
    let sourceFilename: string | null = null;
    let pageCount: number | null = null;
    let requestedGlobal = false;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawDocType = formData.get("docType");
      const rawTitle = formData.get("title");
      const rawIsGlobal = formData.get("isGlobal");
      const file = formData.get("file");
      requestedGlobal = rawIsGlobal === "true";

      const parsedType = knowledgeDocTypeSchema.safeParse(rawDocType);
      if (!parsedType.success) {
        return NextResponse.json(
          { error: "Invalid document type" },
          { status: 400 }
        );
      }

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Please attach a .pdf, .txt, or .md file." },
          { status: 400 }
        );
      }

      let extracted;
      try {
        extracted = await extractTextFromUploadedFile(file);
      } catch (err) {
        return NextResponse.json(
          {
            error:
              err instanceof Error ? err.message : "Could not read uploaded file",
          },
          { status: 400 }
        );
      }

      docType = parsedType.data;
      sourceFilename = file.name;
      pageCount = extracted.pageCount;
      content = extracted.text;
      title =
        typeof rawTitle === "string" && rawTitle.trim().length >= 2
          ? rawTitle.trim()
          : file.name.replace(/\.[^.]+$/, "");
    } else {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return NextResponse.json(
          { error: "Invalid JSON request body" },
          { status: 400 }
        );
      }

      const parsed = createDocumentInputSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: parsed.error.issues[0]?.message || "Invalid document payload",
            issues: parsed.error.issues,
          },
          { status: 400 }
        );
      }

      docType = parsed.data.docType;
      title = parsed.data.title;
      content = parsed.data.content;
      requestedGlobal = Boolean(parsed.data.isGlobal);
    }

    if (
      requestedGlobal &&
      !hasPermission(user.role, "documents:manage_global")
    ) {
      return NextResponse.json(
        { error: "Forbidden: only administrators can publish global documents" },
        { status: 403 }
      );
    }

    const startedAt = Date.now();
    const result = await ingestKnowledgeDocument({
      userId: requestedGlobal ? null : userId,
      isGlobal: requestedGlobal,
      docType,
      title,
      content,
      sourceFilename,
      metadata: pageCount ? { pageCount } : null,
    });

    await recordAiTelemetry({
      userId,
      operation: "ingest_document",
      model: result.embeddingModel ?? "gemini-embedding-2",
      status: "success",
      latencyMs: Date.now() - startedAt,
      ragChunksUsed: result.document.chunkCount,
      metadata: { deduplicated: result.deduplicated, docType },
    });

    return NextResponse.json(
      {
        document: result.document,
        deduplicated: result.deduplicated,
        embeddingModel: result.embeddingModel,
      },
      { status: result.deduplicated ? 200 : 201 }
    );
  } catch (error) {
    console.error("POST /api/documents failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to index knowledge document",
      },
      { status: 500 }
    );
  }
}
