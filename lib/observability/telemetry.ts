import "server-only";
import type { UsageMetadata } from "@google/generative-ai";
import { count, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  AiTelemetryLog,
  AppUser,
  KnowledgeDocument,
  MockInterview,
  UserAnswer,
  type AiOperationType,
  type AiTelemetryLogRow,
} from "@/lib/db/schema";

interface ModelPricingPerMillion {
  inputUsd: number;
  outputUsd: number;
}

const MODEL_PRICING: Record<string, ModelPricingPerMillion> = {
  "gemini-3.8-flash": { inputUsd: 0.15, outputUsd: 0.6 },
  "gemini-3.1-flash-lite": { inputUsd: 0.075, outputUsd: 0.3 },
  "gemini-flash-lite-latest": { inputUsd: 0.075, outputUsd: 0.3 },
  "gemini-2.5-flash": { inputUsd: 0.15, outputUsd: 0.6 },
  "gemini-embedding-2": { inputUsd: 0.02, outputUsd: 0 },
  "gemini-embedding-001": { inputUsd: 0.02, outputUsd: 0 },
};

export function estimateCostUsd(
  model: string,
  promptTokens?: number | null,
  completionTokens?: number | null
): string {
  const pricing = MODEL_PRICING[model] ?? { inputUsd: 0.15, outputUsd: 0.6 };
  const inCost = ((promptTokens ?? 0) / 1_000_000) * pricing.inputUsd;
  const outCost = ((completionTokens ?? 0) / 1_000_000) * pricing.outputUsd;
  return (inCost + outCost).toFixed(6);
}

export async function recordAiTelemetry(entry: {
  userId?: string | null;
  operation: AiOperationType;
  model: string;
  status: "success" | "error";
  latencyMs: number;
  usage?: UsageMetadata | null;
  ragChunksUsed?: number | null;
  mockIdRef?: string | null;
  metadata?: Record<string, unknown> | null;
  errorMessage?: string | null;
}): Promise<void> {
  try {
    const db = getDb();
    const promptTokens = entry.usage?.promptTokenCount ?? null;
    const completionTokens = entry.usage?.candidatesTokenCount ?? null;
    const totalTokens = entry.usage?.totalTokenCount ?? null;

    await db.insert(AiTelemetryLog).values({
      userId: entry.userId ?? null,
      operation: entry.operation,
      model: entry.model,
      status: entry.status,
      latencyMs: Math.max(0, Math.round(entry.latencyMs)),
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd: estimateCostUsd(
        entry.model,
        promptTokens,
        completionTokens
      ),
      ragChunksUsed: entry.ragChunksUsed ?? null,
      mockIdRef: entry.mockIdRef ?? null,
      metadata: entry.metadata ?? null,
      errorMessage: entry.errorMessage
        ? entry.errorMessage.slice(0, 500)
        : null,
    });
  } catch (err) {
    // Telemetry must never break primary user flows.
    console.warn("[telemetry] Failed to persist AI log:", err);
  }
}

function percentile(sortedNumbers: number[], p: number): number {
  if (sortedNumbers.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sortedNumbers.length) - 1;
  return sortedNumbers[Math.max(0, Math.min(sortedNumbers.length - 1, idx))];
}

function buildTelemetrySummary(logs: AiTelemetryLogRow[]) {
  const totalCalls = logs.length;
  const successCalls = logs.filter((l) => l.status === "success").length;
  const latencies = logs.map((l) => l.latencyMs).sort((a, b) => a - b);
  const totalTokens = logs.reduce((acc, l) => acc + (l.totalTokens ?? 0), 0);
  const totalCostUsd = logs.reduce(
    (acc, l) => acc + (parseFloat(l.estimatedCostUsd ?? "0") || 0),
    0
  );

  const byOperationMap = new Map<
    string,
    { operation: string; count: number; avgLatencyMs: number; tokens: number }
  >();

  for (const log of logs) {
    const cur = byOperationMap.get(log.operation) ?? {
      operation: log.operation,
      count: 0,
      avgLatencyMs: 0,
      tokens: 0,
    };
    const nextCount = cur.count + 1;
    cur.avgLatencyMs = Math.round(
      (cur.avgLatencyMs * cur.count + log.latencyMs) / nextCount
    );
    cur.count = nextCount;
    cur.tokens += log.totalTokens ?? 0;
    byOperationMap.set(log.operation, cur);
  }

  return {
    totalCalls,
    successRate:
      totalCalls > 0
        ? Number(((successCalls / totalCalls) * 100).toFixed(1))
        : 100,
    p50LatencyMs: percentile(latencies, 50),
    p95LatencyMs: percentile(latencies, 95),
    totalTokens,
    totalCostUsd: Number(totalCostUsd.toFixed(6)),
    byOperation: Array.from(byOperationMap.values()),
    recentLogs: logs.slice(0, 20).map((l) => ({
      id: l.id,
      operation: l.operation,
      model: l.model,
      status: l.status,
      latencyMs: l.latencyMs,
      totalTokens: l.totalTokens,
      estimatedCostUsd: l.estimatedCostUsd,
      ragChunksUsed: l.ragChunksUsed,
      createdAt: l.createdAt,
    })),
  };
}

export async function getUserTelemetrySummary(userId: string) {
  const db = getDb();
  const logs = await db
    .select()
    .from(AiTelemetryLog)
    .where(eq(AiTelemetryLog.userId, userId))
    .orderBy(desc(AiTelemetryLog.createdAt))
    .limit(200);

  return buildTelemetrySummary(logs);
}

export async function getPlatformTelemetrySummary() {
  const db = getDb();
  const [
    logs,
    [userTotals],
    [activeTotals],
    [adminTotals],
    [interviewTotals],
    [answerTotals],
    [docTotals],
  ] = await Promise.all([
    db
      .select()
      .from(AiTelemetryLog)
      .orderBy(desc(AiTelemetryLog.createdAt))
      .limit(300),
    db.select({ value: count() }).from(AppUser),
    db
      .select({ value: count() })
      .from(AppUser)
      .where(eq(AppUser.isActive, true)),
    db
      .select({ value: count() })
      .from(AppUser)
      .where(eq(AppUser.role, "admin")),
    db.select({ value: count() }).from(MockInterview),
    db.select({ value: count() }).from(UserAnswer),
    db.select({ value: count() }).from(KnowledgeDocument),
  ]);

  return {
    telemetry: buildTelemetrySummary(logs),
    platformStats: {
      totalUsers: Number(userTotals?.value ?? 0),
      activeUsers: Number(activeTotals?.value ?? 0),
      adminUsers: Number(adminTotals?.value ?? 0),
      totalInterviews: Number(interviewTotals?.value ?? 0),
      totalAnswers: Number(answerTotals?.value ?? 0),
      totalDocuments: Number(docTotals?.value ?? 0),
    },
  };
}
