export interface RateLimitConfig {
  bucket: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
  retryAfterSeconds: number;
}

// Per-process sliding window timestamps keyed by `${bucket}:${userId}`.
const windowStore = new Map<string, number[]>();

export const RATE_LIMITS = {
  createInterview: {
    bucket: "interviews:create",
    limit: 12,
    windowMs: 60 * 60 * 1000, // 12 per hour
  },
  evaluateAnswer: {
    bucket: "interviews:evaluate",
    limit: 40,
    windowMs: 15 * 60 * 1000, // 40 per 15 min
  },
  transcribeAudio: {
    bucket: "ai:transcribe",
    limit: 40,
    windowMs: 15 * 60 * 1000, // 40 per 15 min
  },
  ingestDocument: {
    bucket: "documents:ingest",
    limit: 20,
    windowMs: 60 * 60 * 1000, // 20 per hour
  },
  searchKnowledge: {
    bucket: "documents:search",
    limit: 60,
    windowMs: 15 * 60 * 1000, // 60 per 15 min
  },
  authLogin: {
    bucket: "auth:login",
    limit: 15,
    windowMs: 15 * 60 * 1000, // 15 per 15 min
  },
  authRegister: {
    bucket: "auth:register",
    limit: 10,
    windowMs: 60 * 60 * 1000, // 10 per hour
  },
} as const satisfies Record<string, RateLimitConfig>;

/**
 * Sliding-window per-user rate limiter. Prunes expired timestamps lazily
 * and caps map growth for long-running server instances.
 */
export function checkRateLimit(
  userId: string,
  config: RateLimitConfig,
  nowMs: number = Date.now()
): RateLimitResult {
  const key = `${config.bucket}:${userId}`;
  const cutoff = nowMs - config.windowMs;

  const existing = windowStore.get(key) ?? [];
  const active = existing.filter((ts) => ts > cutoff);

  if (active.length >= config.limit) {
    const oldest = active[0] ?? nowMs;
    const resetAtMs = oldest + config.windowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((resetAtMs - nowMs) / 1000)
    );
    windowStore.set(key, active);
    return {
      allowed: false,
      limit: config.limit,
      remaining: 0,
      resetAtMs,
      retryAfterSeconds,
    };
  }

  active.push(nowMs);
  windowStore.set(key, active);

  // Opportunistic sweep to prevent unbounded memory growth across many users.
  if (windowStore.size > 2000) {
    for (const [entryKey, timestamps] of windowStore.entries()) {
      if (timestamps.length === 0 || timestamps[timestamps.length - 1] <= cutoff) {
        windowStore.delete(entryKey);
      }
    }
  }

  return {
    allowed: true,
    limit: config.limit,
    remaining: Math.max(0, config.limit - active.length),
    resetAtMs: nowMs + config.windowMs,
    retryAfterSeconds: 0,
  };
}

export function buildRateLimitHeaders(
  result: RateLimitResult
): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAtMs / 1000)),
  };
  if (!result.allowed) {
    headers["Retry-After"] = String(result.retryAfterSeconds);
  }
  return headers;
}

export function clearRateLimitStoreForTests(): void {
  windowStore.clear();
}
