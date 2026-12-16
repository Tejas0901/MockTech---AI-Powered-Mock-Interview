import type { KnowledgeDocType, RagCitation } from "@/lib/db/schema";

export interface RankedChunkCandidate {
  chunkId: number;
  docId: string;
  docTitle: string;
  docType: KnowledgeDocType;
  sectionTitle: string | null;
  content: string;
  rawScore: number;
}

export interface FusedChunkResult {
  chunkId: number;
  docId: string;
  docTitle: string;
  docType: KnowledgeDocType;
  sectionTitle: string | null;
  content: string;
  rrfScore: number;
  denseRank: number | null;
  lexicalRank: number | null;
  matchedBy: "hybrid" | "vector" | "keyword";
}

export interface RrfOptions {
  k?: number;
  denseWeight?: number;
  lexicalWeight?: number;
  topK?: number;
}

/**
 * Reciprocal Rank Fusion (RRF) combining dense vector rankings and sparse
 * Postgres full-text rankings into one calibrated relevance ordering.
 */
export function fuseRankingsRrf(
  denseResults: RankedChunkCandidate[],
  lexicalResults: RankedChunkCandidate[],
  options: RrfOptions = {}
): FusedChunkResult[] {
  const k = options.k ?? 60;
  const denseWeight = options.denseWeight ?? 1.0;
  const lexicalWeight = options.lexicalWeight ?? 1.0;
  const topK = options.topK ?? 6;

  const byChunkId = new Map<
    number,
    {
      candidate: RankedChunkCandidate;
      denseRank: number | null;
      lexicalRank: number | null;
      rrfScore: number;
    }
  >();

  denseResults.forEach((candidate, index) => {
    const rank = index + 1;
    const score = denseWeight / (k + rank);
    const existing = byChunkId.get(candidate.chunkId);

    if (existing) {
      existing.denseRank = rank;
      existing.rrfScore += score;
    } else {
      byChunkId.set(candidate.chunkId, {
        candidate,
        denseRank: rank,
        lexicalRank: null,
        rrfScore: score,
      });
    }
  });

  lexicalResults.forEach((candidate, index) => {
    const rank = index + 1;
    const score = lexicalWeight / (k + rank);
    const existing = byChunkId.get(candidate.chunkId);

    if (existing) {
      existing.lexicalRank = rank;
      existing.rrfScore += score;
    } else {
      byChunkId.set(candidate.chunkId, {
        candidate,
        denseRank: null,
        lexicalRank: rank,
        rrfScore: score,
      });
    }
  });

  return Array.from(byChunkId.values())
    .sort((a, b) => b.rrfScore - a.rrfScore)
    .slice(0, topK)
    .map(({ candidate, denseRank, lexicalRank, rrfScore }) => ({
      chunkId: candidate.chunkId,
      docId: candidate.docId,
      docTitle: candidate.docTitle,
      docType: candidate.docType,
      sectionTitle: candidate.sectionTitle,
      content: candidate.content,
      rrfScore: Number(rrfScore.toFixed(6)),
      denseRank,
      lexicalRank,
      matchedBy:
        denseRank !== null && lexicalRank !== null
          ? "hybrid"
          : denseRank !== null
            ? "vector"
            : "keyword",
    }));
}

export function buildCitationSnippet(content: string, maxLength = 220): string {
  const clean = content.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

export function toRagCitation(result: FusedChunkResult): RagCitation {
  return {
    chunkId: result.chunkId,
    docId: result.docId,
    docTitle: result.docTitle,
    docType: result.docType,
    sectionTitle: result.sectionTitle,
    snippet: buildCitationSnippet(result.content),
    score: result.rrfScore,
    matchedBy: result.matchedBy,
  };
}
