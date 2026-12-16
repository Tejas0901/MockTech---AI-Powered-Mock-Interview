import "server-only";
import { createHash, randomUUID } from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  DocumentChunk,
  KnowledgeDocument,
  type KnowledgeDocType,
  type KnowledgeDocumentRow,
} from "@/lib/db/schema";
import { chunkDocumentText } from "@/lib/rag/chunker";
import { embedDocumentChunks } from "@/lib/rag/embeddings";
import { BUILTIN_PREP_KNOWLEDGE_DOCS } from "@/lib/rag/seed-kb";

export interface IngestDocumentInput {
  userId: string | null;
  isGlobal?: boolean;
  docType: KnowledgeDocType;
  title: string;
  content: string;
  sourceFilename?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface IngestDocumentResult {
  document: KnowledgeDocumentRow;
  deduplicated: boolean;
  embeddingModel?: string;
}

function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export async function ingestKnowledgeDocument(
  input: IngestDocumentInput
): Promise<IngestDocumentResult> {
  const normalizedContent = input.content.replace(/\r\n/g, "\n").trim();
  if (normalizedContent.length < 20) {
    throw new Error("Document content must be at least 20 characters.");
  }

  const isGlobal = Boolean(input.isGlobal);
  const contentHash = sha256Hex(normalizedContent);
  const db = getDb();

  // Deduplicate identical document uploads for the same owner & docType.
  const ownerMatch = isGlobal
    ? and(
        eq(KnowledgeDocument.isGlobal, true),
        isNull(KnowledgeDocument.userId)
      )
    : eq(KnowledgeDocument.userId, input.userId!);

  const existing = await db
    .select()
    .from(KnowledgeDocument)
    .where(
      and(
        ownerMatch,
        eq(KnowledgeDocument.docType, input.docType),
        eq(KnowledgeDocument.contentHash, contentHash)
      )
    )
    .limit(1);

  if (existing[0]) {
    return { document: existing[0], deduplicated: true };
  }

  const chunks = chunkDocumentText(normalizedContent);
  if (chunks.length === 0) {
    throw new Error("Could not extract indexable chunks from this document.");
  }

  const { embeddings, model: embeddingModel } = await embedDocumentChunks(
    chunks,
    input.title
  );

  const docId = randomUUID();
  const [insertedDoc] = await db
    .insert(KnowledgeDocument)
    .values({
      docId,
      userId: isGlobal ? null : input.userId,
      isGlobal,
      docType: input.docType,
      title: input.title.trim().slice(0, 255),
      sourceFilename: input.sourceFilename ?? null,
      contentHash,
      rawTextLength: normalizedContent.length,
      chunkCount: chunks.length,
      metadata: {
        ...(input.metadata ?? {}),
        embeddingModel,
      },
    })
    .returning();

  await db.insert(DocumentChunk).values(
    chunks.map((chunk, idx) => ({
      docIdRef: docId,
      userId: isGlobal ? null : input.userId,
      isGlobal,
      docType: input.docType,
      chunkIndex: chunk.chunkIndex,
      sectionTitle: chunk.sectionTitle,
      content: chunk.content,
      tokenEstimate: chunk.tokenEstimate,
      embedding: embeddings[idx],
    }))
  );

  return {
    document: insertedDoc,
    deduplicated: false,
    embeddingModel,
  };
}

let seedPromise: Promise<void> | null = null;

/**
 * Ensure built-in engineering prep documents are indexed once for hybrid RAG.
 * Safe to call repeatedly; checks existing global docs and deduplicates by SHA-256.
 */
export async function ensureGlobalPrepKnowledgeSeeded(): Promise<void> {
  const db = getDb();
  const existingGlobal = await db
    .select({ id: KnowledgeDocument.id })
    .from(KnowledgeDocument)
    .where(eq(KnowledgeDocument.isGlobal, true))
    .limit(1);

  if (existingGlobal.length > 0) return;

  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        for (const doc of BUILTIN_PREP_KNOWLEDGE_DOCS) {
          await ingestKnowledgeDocument({
            userId: null,
            isGlobal: true,
            docType: doc.docType,
            title: doc.title,
            content: doc.content,
            sourceFilename: "builtin-knowledge-base.md",
            metadata: { builtin: true },
          });
        }
      } finally {
        seedPromise = null;
      }
    })();
  }

  await seedPromise;
}
