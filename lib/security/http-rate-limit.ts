import { NextResponse } from "next/server";
import { and, asc, eq, gt, lt } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { RateLimitHit } from "@/lib/db/schema";
import {
  buildRateLimitHeaders,
  checkRateLimit,
  type RateLimitConfig,
  type RateLimitResult,
} from "@/lib/security/rate-limit";

async function checkDistributedRateLimit(
  userId: string,
  config: RateLimitConfig,
  nowMs: number = Date.now()
): Promise<RateLimitResult> {
  const bucketKey = `${config.bucket}:${userId}`;
  const cutoff = new Date(nowMs - config.windowMs);
  const db = getDb();

  const activeRows = await db
    .select({ createdAt: RateLimitHit.createdAt })
    .from(RateLimitHit)
    .where(
      and(
        eq(RateLimitHit.bucketKey, bucketKey),
        gt(RateLimitHit.createdAt, cutoff)
      )
    )
    .orderBy(asc(RateLimitHit.createdAt))
    .limit(config.limit);

  if (activeRows.length >= config.limit) {
    const oldestMs = activeRows[0]?.createdAt.getTime() ?? nowMs;
    const resetAtMs = oldestMs + config.windowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((resetAtMs - nowMs) / 1000)
    );
    return {
      allowed: false,
      limit: config.limit,
      remaining: 0,
      resetAtMs,
      retryAfterSeconds,
    };
  }

  await db.insert(RateLimitHit).values({
    bucketKey,
    createdAt: new Date(nowMs),
  });

  // Opportunistic sweep of old rate-limit events (>24h) on every ~20th call.
  if (Math.random() < 0.05) {
    const pruneCutoff = new Date(nowMs - 24 * 60 * 60 * 1000);
    await db
      .delete(RateLimitHit)
      .where(lt(RateLimitHit.createdAt, pruneCutoff))
      .catch(() => {});
  }

  return {
    allowed: true,
    limit: config.limit,
    remaining: Math.max(0, config.limit - (activeRows.length + 1)),
    resetAtMs: nowMs + config.windowMs,
    retryAfterSeconds: 0,
  };
}

/**
 * Enforce sliding-window rate limits backed by Neon Postgres so serverless
 * instances share limits globally, falling back to in-process tracking if DB
 * rate-limit storage is unavailable (e.g., mocked test contexts).
 */
export async function enforceUserRateLimit(
  userId: string,
  config: RateLimitConfig
): Promise<NextResponse | null> {
  let result: RateLimitResult;
  try {
    result = await checkDistributedRateLimit(userId, config);
  } catch {
    result = checkRateLimit(userId, config);
  }

  if (result.allowed) return null;

  return NextResponse.json(
    {
      error: `Rate limit exceeded. Please wait ${result.retryAfterSeconds}s before trying again.`,
    },
    {
      status: 429,
      headers: buildRateLimitHeaders(result),
    }
  );
}
