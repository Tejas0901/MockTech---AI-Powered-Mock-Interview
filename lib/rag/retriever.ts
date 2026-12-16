import "server-only";
import { and, asc, cosineDistance, desc, eq, inArray, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  DocumentChunk,
  KnowledgeDocument,
  type KnowledgeDocType,
  type RagCitation,
} from "@/lib/db/schema";
import { embedText } from "@/lib/rag/embeddings";
import {
  fuseRankingsRrf,
  toRagCitation,
  type FusedChunkResult,
  type RankedChunkCandidate,
} from "@/lib/rag/rrf";

export interface HybridRetrieveParams {
  query: string;
  userId: string;
  docIds?: string[];
  docTypes?: KnowledgeDocType[];
  includeGlobal?: boolean;
  topK?: number;
  candidatePool?: number;
}

export interface HybridRetrieveResponse {
  results: FusedChunkResult[];
  citations: RagCitation[];
  embeddingModel: string;
}

/**
 * Build a safe OR-joined Postgres tsquery string from free-form text so partial
 * technical keyword matches (e.g. "Redis pgvector idempotency") rank cleanly
 * without failing on special characters.
 */
function buildSafeOrTsQuery(rawQuery: string): string | null {
  const tokens = Array.from(
    new Set(
      (rawQuery.toLowerCase().match(/[a-z0-9]{2,}/g) ?? []).slice(0, 24)
    )
  );
  if (tokens.length === 0) return null;
  return tokens.join(" | ");
}

export async function retrieveHybridContext(
  params: HybridRetrieveParams
): Promise<HybridRetrieveResponse> {
  const trimmedQuery = params.query.trim();
  if (!trimmedQuery) {
    return { results: [], citations: [], embeddingModel: "none" };
  }

  const topK = params.topK ?? 6;
  const candidatePool = params.candidatePool ?? Math.max(topK * 3, 15);
  const includeGlobal = params.includeGlobal ?? true;

  const accessFilter = includeGlobal
    ? or(
        eq(DocumentChunk.userId, params.userId),
        eq(DocumentChunk.isGlobal, true)
      )
    : eq(DocumentChunk.userId, params.userId);

  const filters: Array<SQL | undefined> = [accessFilter];

  if (params.docIds && params.docIds.length > 0) {
    filters.push(inArray(DocumentChunk.docIdRef, params.docIds));
  }
  if (params.docTypes && params.docTypes.length > 0) {
    filters.push(inArray(DocumentChunk.docType, params.docTypes));
  }

  const whereClause = and(...filters);
  const db = getDb();

  // 1. Dense semantic search via pgvector cosine distance
  const { values: queryEmbedding, model: embeddingModel } = await embedText(
    trimmedQuery,
    { taskType: "RETRIEVAL_QUERY" }
  );

  const distanceExpr = cosineDistance(DocumentChunk.embedding, queryEmbedding);

  const densePromise = db
    .select({
      chunkId: DocumentChunk.id,
      docId: DocumentChunk.docIdRef,
      docTitle: KnowledgeDocument.title,
      docType: DocumentChunk.docType,
      sectionTitle: DocumentChunk.sectionTitle,
      content: DocumentChunk.content,
      distance: distanceExpr,
    })
    .from(DocumentChunk)
    .innerJoin(
      KnowledgeDocument,
      eq(DocumentChunk.docIdRef, KnowledgeDocument.docId)
    )
    .where(whereClause)
    .orderBy(asc(distanceExpr))
    .limit(candidatePool);

  // 2. Sparse lexical search via Postgres tsvector + ts_rank_cd
  const orTsQuery = buildSafeOrTsQuery(trimmedQuery);
  const tsVectorExpr = sql`to_tsvector('english', coalesce(${DocumentChunk.sectionTitle}, '') || ' ' || ${DocumentChunk.content})`;
  const tsQueryExpr = orTsQuery
    ? sql`to_tsquery('english', ${orTsQuery})`
    : null;
  const ftsRankExpr = tsQueryExpr
    ? sql<number>`ts_rank_cd(${tsVectorExpr}, ${tsQueryExpr})`
    : null;

  const lexicalPromise =
    tsQueryExpr && ftsRankExpr
      ? db
          .select({
            chunkId: DocumentChunk.id,
            docId: DocumentChunk.docIdRef,
            docTitle: KnowledgeDocument.title,
            docType: DocumentChunk.docType,
            sectionTitle: DocumentChunk.sectionTitle,
            content: DocumentChunk.content,
            rank: ftsRankExpr,
          })
          .from(DocumentChunk)
          .innerJoin(
            KnowledgeDocument,
            eq(DocumentChunk.docIdRef, KnowledgeDocument.docId)
          )
          .where(and(whereClause, sql`${tsVectorExpr} @@ ${tsQueryExpr}`))
          .orderBy(desc(ftsRankExpr))
          .limit(candidatePool)
      : Promise.resolve([]);

  const [denseRows, lexicalRows] = await Promise.all([
    densePromise,
    lexicalPromise,
  ]);

  const denseCandidates: RankedChunkCandidate[] = denseRows.map((row) => ({
    chunkId: row.chunkId,
    docId: row.docId,
    docTitle: row.docTitle,
    docType: row.docType,
    sectionTitle: row.sectionTitle,
    content: row.content,
    rawScore: Math.max(0, 1 - Number(row.distance)),
  }));

  const lexicalCandidates: RankedChunkCandidate[] = lexicalRows.map((row) => ({
    chunkId: row.chunkId,
    docId: row.docId,
    docTitle: row.docTitle,
    docType: row.docType,
    sectionTitle: row.sectionTitle,
    content: row.content,
    rawScore: Number(row.rank),
  }));

  const results = fuseRankingsRrf(denseCandidates, lexicalCandidates, {
    k: 60,
    denseWeight: 1.0,
    lexicalWeight: 0.9,
    topK,
  });

  return {
    results,
    citations: results.map(toRagCitation),
    embeddingModel,
  };
}
