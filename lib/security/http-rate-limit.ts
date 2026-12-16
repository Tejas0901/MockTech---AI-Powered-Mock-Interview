import { NextResponse } from "next/server";
import {
  buildRateLimitHeaders,
  checkRateLimit,
  type RateLimitConfig,
} from "@/lib/security/rate-limit";

export function enforceUserRateLimit(
  userId: string,
  config: RateLimitConfig
): NextResponse | null {
  const result = checkRateLimit(userId, config);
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
