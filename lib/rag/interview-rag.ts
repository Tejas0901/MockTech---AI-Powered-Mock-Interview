import "server-only";
import { and, eq, inArray, or } from "drizzle-orm";
import type { RagPromptContext } from "@/lib/ai/gemini";
import { getDb } from "@/lib/db";
import {
  InterviewDocument,
  KnowledgeDocument,
  type RagCitation,
} from "@/lib/db/schema";
import { ensureGlobalPrepKnowledgeSeeded } from "@/lib/rag/ingest";
import { retrieveHybridContext } from "@/lib/rag/retriever";
import type { FusedChunkResult } from "@/lib/rag/rrf";

export interface MultiSourceRagResult {
  promptContexts: RagPromptContext[];
  citations: RagCitation[];
  embeddingModel?: string;
}

export async function verifyAccessibleDocIds(
  userId: string,
  requestedDocIds: string[]
): Promise<string[]> {
  if (requestedDocIds.length === 0) return [];

  const db = getDb();
  const rows = await db
    .select({ docId: KnowledgeDocument.docId })
    .from(KnowledgeDocument)
    .where(
      and(
        inArray(KnowledgeDocument.docId, requestedDocIds),
        or(
          eq(KnowledgeDocument.userId, userId),
          eq(KnowledgeDocument.isGlobal, true)
        )
      )
    );

  return rows.map((row) => row.docId);
}

export async function getAttachedInterviewDocIds(
  mockId: string
): Promise<string[]> {
  const db = getDb();
  const rows = await db
    .select({ docIdRef: InterviewDocument.docIdRef })
    .from(InterviewDocument)
    .where(eq(InterviewDocument.mockIdRef, mockId));

  return rows.map((row) => row.docIdRef);
}

export async function retrieveMultiSourceInterviewContext(params: {
  userId: string;
  query: string;
  attachedDocIds: string[];
  topKAttached?: number;
  topKGlobal?: number;
}): Promise<MultiSourceRagResult> {
  try {
    await ensureGlobalPrepKnowledgeSeeded();

    const topKAttached = params.topKAttached ?? 4;
    const topKGlobal = params.topKGlobal ?? 3;
    const mergedResults: FusedChunkResult[] = [];
    const mergedCitations: RagCitation[] = [];
    const seenChunkIds = new Set<number>();
    let embeddingModel: string | undefined;

    const appendUnique = (
      results: FusedChunkResult[],
      citations: RagCitation[]
    ) => {
      results.forEach((res, idx) => {
        if (seenChunkIds.has(res.chunkId)) return;
        seenChunkIds.add(res.chunkId);
        mergedResults.push(res);
        if (citations[idx]) {
          mergedCitations.push(citations[idx]);
        }
      });
    };

    if (params.attachedDocIds.length > 0) {
      const [attachedRes, prepRes] = await Promise.all([
        retrieveHybridContext({
          query: params.query,
          userId: params.userId,
          docIds: params.attachedDocIds,
          includeGlobal: true,
          topK: topKAttached,
        }),
        retrieveHybridContext({
          query: params.query,
          userId: params.userId,
          docTypes: ["prep_doc"],
          includeGlobal: true,
          topK: topKGlobal,
        }),
      ]);

      embeddingModel = attachedRes.embeddingModel || prepRes.embeddingModel;
      appendUnique(attachedRes.results, attachedRes.citations);
      appendUnique(prepRes.results, prepRes.citations);
    } else {
      const generalRes = await retrieveHybridContext({
        query: params.query,
        userId: params.userId,
        includeGlobal: true,
        topK: topKAttached + topKGlobal,
      });

      embeddingModel = generalRes.embeddingModel;
      appendUnique(generalRes.results, generalRes.citations);
    }

    return {
      promptContexts: mergedResults.map((chunk) => ({
        docTitle: chunk.docTitle,
        docType: chunk.docType,
        sectionTitle: chunk.sectionTitle,
        content: chunk.content,
      })),
      citations: mergedCitations,
      embeddingModel,
    };
  } catch (error) {
    console.warn("[rag] Retrieval skipped due to error:", error);
    return { promptContexts: [], citations: [] };
  }
}
