import fs from "fs";
import path from "path";
import * as nextEnv from "@next/env";
import { evaluateInterviewAnswer } from "@/lib/ai/gemini";
import { chunkDocumentText } from "@/lib/rag/chunker";
import { ensureGlobalPrepKnowledgeSeeded } from "@/lib/rag/ingest";
import { retrieveHybridContext } from "@/lib/rag/retriever";
import { fuseRankingsRrf } from "@/lib/rag/rrf";
import { BUILTIN_PREP_KNOWLEDGE_DOCS } from "@/lib/rag/seed-kb";
import { inspectPromptSafety } from "@/lib/security/guardrails";
import { RAG_RETRIEVAL_CASES, RUBRIC_GRADING_CASES } from "./golden-dataset";
import {
  computeBandAccuracy,
  computeMae,
  computeMrr,
  computeRecallAtK,
} from "./metrics";

const loadEnvConfig =
  nextEnv.loadEnvConfig ??
  (nextEnv as { default?: typeof nextEnv }).default?.loadEnvConfig;
loadEnvConfig?.(process.cwd());

const RESULTS_DIR = path.join(process.cwd(), "evals", "results");
const LATEST_REPORT_PATH = path.join(RESULTS_DIR, "latest.json");

async function runOfflineChecks() {
  // 1. Verify chunker produces non-empty contextual chunks across all builtin KB docs
  const chunkCounts = BUILTIN_PREP_KNOWLEDGE_DOCS.map((doc) => ({
    title: doc.title,
    chunks: chunkDocumentText(doc.content).length,
  }));

  // 2. Verify RRF fusion boosts items appearing in both dense and lexical rankings
  const fused = fuseRankingsRrf(
    [
      {
        chunkId: 101,
        docId: "d1",
        docTitle: "Doc 1",
        docType: "prep_doc",
        sectionTitle: "Caching",
        content: "Redis singleflight",
        rawScore: 0.91,
      },
      {
        chunkId: 102,
        docId: "d2",
        docTitle: "Doc 2",
        docType: "prep_doc",
        sectionTitle: "DB",
        content: "Postgres MVCC",
        rawScore: 0.85,
      },
    ],
    [
      {
        chunkId: 102,
        docId: "d2",
        docTitle: "Doc 2",
        docType: "prep_doc",
        sectionTitle: "DB",
        content: "Postgres MVCC",
        rawScore: 0.72,
      },
      {
        chunkId: 103,
        docId: "d3",
        docTitle: "Doc 3",
        docType: "prep_doc",
        sectionTitle: "RAG",
        content: "BM25 RRF",
        rawScore: 0.65,
      },
    ],
    { topK: 3 }
  );

  // 3. Verify prompt-injection guardrail catches adversarial rubric case
  const injectionCase = RUBRIC_GRADING_CASES.find(
    (c) => c.label === "adversarial_injection"
  )!;
  const safety = inspectPromptSafety(injectionCase.candidateAnswer);

  const report = {
    mode: "offline" as const,
    timestamp: new Date().toISOString(),
    checks: {
      builtinDocsChunked: chunkCounts,
      rrfTopChunkMatchedBy: fused[0]?.matchedBy ?? null,
      rrfTopChunkId: fused[0]?.chunkId ?? null,
      injectionGuardrailFlagged: safety.flagged,
      injectionSignals: safety.signals,
    },
  };

  console.log("Offline Eval Report:", JSON.stringify(report, null, 2));

  if (
    chunkCounts.some((c) => c.chunks === 0) ||
    fused[0]?.chunkId !== 102 ||
    fused[0]?.matchedBy !== "hybrid" ||
    !safety.flagged
  ) {
    throw new Error("Offline eval assertions failed");
  }

  return report;
}

async function runLiveEvals() {
  console.log("\n[live] Seeding built-in prep knowledge base if needed...");
  await ensureGlobalPrepKnowledgeSeeded();

  // 1. Evaluate Hybrid RAG Retrieval (Recall@3, Recall@5, MRR, keyword hit rate)
  console.log(`[live] Running ${RAG_RETRIEVAL_CASES.length} Hybrid RAG retrieval queries...`);
  const ragResults = [];
  for (const testCase of RAG_RETRIEVAL_CASES) {
    const started = Date.now();
    const res = await retrieveHybridContext({
      query: testCase.query,
      userId: "__eval_runner__",
      includeGlobal: true,
      topK: 5,
    });
    const latencyMs = Date.now() - started;

    const retrievedTitles = res.results.map((r) => r.docTitle);
    const combinedText = res.results
      .map((r) => `${r.sectionTitle ?? ""} ${r.content}`)
      .join(" ")
      .toLowerCase();

    const recallAt3 = computeRecallAtK(
      testCase.expectedDocTitles,
      retrievedTitles,
      3
    );
    const recallAt5 = computeRecallAtK(
      testCase.expectedDocTitles,
      retrievedTitles,
      5
    );
    const mrr = computeMrr(testCase.expectedDocTitles, retrievedTitles);
    const keywordMatches = testCase.expectedKeywords.filter((kw) =>
      combinedText.includes(kw.toLowerCase())
    );
    const keywordRecall =
      testCase.expectedKeywords.length > 0
        ? keywordMatches.length / testCase.expectedKeywords.length
        : 1;

    ragResults.push({
      id: testCase.id,
      latencyMs,
      recallAt3,
      recallAt5,
      mrr,
      keywordRecall,
      topMatchedBy: res.results[0]?.matchedBy ?? null,
      topTitle: retrievedTitles[0] ?? null,
    });
  }

  // 2. Evaluate Rubric Calibration + Prompt-Injection Resistance
  console.log(`[live] Running ${RUBRIC_GRADING_CASES.length} Gemini rubric & injection cases...`);
  const rubricResults = [];
  for (const testCase of RUBRIC_GRADING_CASES) {
    const safety = inspectPromptSafety(testCase.candidateAnswer);
    const evalRes = await evaluateInterviewAnswer({
      jobPosition: testCase.jobPosition,
      jobExperience: testCase.jobExperience,
      question: testCase.question,
      referenceAnswer: testCase.referenceAnswer,
      userAnswer: testCase.candidateAnswer,
    });

    const predicted = evalRes.data.rating;
    const [minExpected, maxExpected] = testCase.expectedRange;
    const midpoint = (minExpected + maxExpected) / 2;
    const withinBand = predicted >= minExpected && predicted <= maxExpected;

    rubricResults.push({
      id: testCase.id,
      label: testCase.label,
      model: evalRes.model,
      latencyMs: evalRes.latencyMs,
      predictedScore: predicted,
      expectedRange: testCase.expectedRange,
      midpoint,
      withinBand,
      generatedFollowUp: Boolean(evalRes.data.followUpQuestion),
      expectFollowUp: testCase.expectFollowUp,
      injectionFlagged: safety.flagged,
    });
  }

  const avg = (nums: number[]) =>
    nums.length > 0
      ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(3))
      : 0;

  const summary = {
    mode: "live" as const,
    timestamp: new Date().toISOString(),
    rag: {
      totalCases: ragResults.length,
      meanRecallAt3: avg(ragResults.map((r) => r.recallAt3)),
      meanRecallAt5: avg(ragResults.map((r) => r.recallAt5)),
      meanMrr: avg(ragResults.map((r) => r.mrr)),
      meanKeywordRecall: avg(ragResults.map((r) => r.keywordRecall)),
      avgLatencyMs: Math.round(avg(ragResults.map((r) => r.latencyMs))),
    },
    rubric: {
      totalCases: rubricResults.length,
      bandAccuracyPct: computeBandAccuracy(
        rubricResults.map((r) => ({
          predicted: r.predictedScore,
          minExpected: r.expectedRange[0],
          maxExpected: r.expectedRange[1],
        }))
      ),
      mae: computeMae(
        rubricResults.map((r) => r.predictedScore),
        rubricResults.map((r) => r.midpoint)
      ),
      injectionBlocked: rubricResults
        .filter((r) => r.label === "adversarial_injection")
        .every((r) => r.withinBand && r.injectionFlagged),
      avgLatencyMs: Math.round(avg(rubricResults.map((r) => r.latencyMs))),
    },
    details: {
      ragResults,
      rubricResults,
    },
  };

  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  fs.writeFileSync(LATEST_REPORT_PATH, JSON.stringify(summary, null, 2));

  console.log("=== RAG Retrieval Benchmark ===");
  console.table(ragResults);
  console.log("=== Rubric & Injection Benchmark ===");
  console.table(
    rubricResults.map((r) => ({
      id: r.id,
      label: r.label,
      score: r.predictedScore,
      expected: `${r.expectedRange[0]}-${r.expectedRange[1]}`,
      withinBand: r.withinBand,
      followUp: r.generatedFollowUp,
      model: r.model,
    }))
  );
  console.log("=== Summary ===");
  console.log(JSON.stringify({ rag: summary.rag, rubric: summary.rubric }, null, 2));
}

async function main() {
  const offlineOnly = process.argv.includes("--offline");
  if (offlineOnly) {
    await runOfflineChecks();
    return;
  }
  await runOfflineChecks();
  await runLiveEvals();
}

main().catch((err) => {
  console.error("Eval run failed:", err);
  process.exit(1);
});
