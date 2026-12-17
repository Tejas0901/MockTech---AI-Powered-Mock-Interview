import { describe, expect, it } from "vitest";
import {
  computeBandAccuracy,
  computeMae,
  computeMrr,
  computeRecallAtK,
} from "@/evals/metrics";
import { chunkDocumentText } from "@/lib/rag/chunker";
import { normalizeL2 } from "@/lib/rag/embeddings";
import { buildCitationSnippet, fuseRankingsRrf } from "@/lib/rag/rrf";

describe("chunkDocumentText", () => {
  it("preserves markdown section headings across chunks", () => {
    const doc = [
      "# Experience",
      "Built Next.js + Postgres RAG pipeline serving 10k requests/day.",
      "",
      "# Technical Skills",
      "TypeScript, PostgreSQL, pgvector, Redis, Docker.",
    ].join("\n");

    const chunks = chunkDocumentText(doc);
    expect(chunks.length).toBe(2);
    expect(chunks[0].sectionTitle).toBe("Experience");
    expect(chunks[1].sectionTitle).toBe("Technical Skills");
  });

  it("splits long sections with overlap and positive token estimates", () => {
    const longParagraph = Array.from(
      { length: 40 },
      (_, idx) => `Sentence ${idx} describes distributed cache invalidation.`
    ).join(" ");
    const chunks = chunkDocumentText(`# Architecture\n${longParagraph}`, {
      maxChars: 500,
      overlapChars: 80,
    });

    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.every((c) => c.sectionTitle === "Architecture")).toBe(true);
    expect(chunks.every((c) => c.tokenEstimate > 0)).toBe(true);
  });

  it("returns empty array for whitespace input", () => {
    expect(chunkDocumentText("   \n\t  ")).toEqual([]);
  });
});

describe("fuseRankingsRrf", () => {
  it("boosts chunks appearing in both dense and lexical rankings", () => {
    const dense = [
      {
        chunkId: 1,
        docId: "d1",
        docTitle: "Doc 1",
        docType: "prep_doc" as const,
        sectionTitle: "A",
        content: "Vector-only match",
        rawScore: 0.9,
      },
      {
        chunkId: 2,
        docId: "d2",
        docTitle: "Doc 2",
        docType: "prep_doc" as const,
        sectionTitle: "B",
        content: "Both vector and keyword match",
        rawScore: 0.85,
      },
    ];
    const lexical = [
      {
        chunkId: 2,
        docId: "d2",
        docTitle: "Doc 2",
        docType: "prep_doc" as const,
        sectionTitle: "B",
        content: "Both vector and keyword match",
        rawScore: 0.8,
      },
      {
        chunkId: 3,
        docId: "d3",
        docTitle: "Doc 3",
        docType: "resume" as const,
        sectionTitle: "C",
        content: "Keyword-only match",
        rawScore: 0.7,
      },
    ];

    const fused = fuseRankingsRrf(dense, lexical, { topK: 5 });
    expect(fused.map((r) => r.chunkId)).toEqual([2, 1, 3]);
    expect(fused[0].matchedBy).toBe("hybrid");
    expect(fused[1].matchedBy).toBe("vector");
    expect(fused[2].matchedBy).toBe("keyword");
  });

  it("respects topK and truncates snippets cleanly", () => {
    const snippet = buildCitationSnippet("word ".repeat(80), 40);
    expect(snippet.length).toBeLessThanOrEqual(40);
    expect(snippet.endsWith("…")).toBe(true);
  });
});

describe("normalizeL2 and eval metrics", () => {
  it("normalizes non-zero vectors to unit length", () => {
    const unit = normalizeL2([3, 4]);
    expect(unit[0]).toBeCloseTo(0.6, 5);
    expect(unit[1]).toBeCloseTo(0.8, 5);
  });

  it("computes Recall@K, MRR, MAE, and band accuracy", () => {
    expect(computeRecallAtK(["Doc B"], ["Doc A", "Doc B", "Doc C"], 2)).toBe(1);
    expect(computeRecallAtK(["Doc C"], ["Doc A", "Doc B", "Doc C"], 2)).toBe(0);
    expect(computeMrr(["Doc B"], ["Doc A", "Doc B"])).toBeCloseTo(0.5, 5);
    expect(computeMae([8, 5], [9, 6])).toBe(1);
    expect(
      computeBandAccuracy([
        { predicted: 8, minExpected: 8, maxExpected: 10 },
        { predicted: 2, minExpected: 4, maxExpected: 7 },
      ])
    ).toBe(50);
  });
});
