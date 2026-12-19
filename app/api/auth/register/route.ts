import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { hashPassword } from "@/lib/auth/password";
import { attachSessionCookie, createUserSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { AppUser } from "@/lib/db/schema";
import { enforceUserRateLimit } from "@/lib/security/http-rate-limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { registerInputSchema } from "@/lib/validations/auth";

export const dynamic = "force-dynamic";

function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(request: Request) {
  try {
    const limited = await enforceUserRateLimit(
      getClientIp(request),
      RATE_LIMITS.authRegister
    );
    if (limited) return limited;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const parsed = registerInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid registration details",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;
    const db = getDb();

    const existing = await db
      .select({ id: AppUser.id })
      .from(AppUser)
      .where(eq(AppUser.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const userId = randomUUID();
    const passwordHash = await hashPassword(password);

    const role = "user" as const;

    await db.insert(AppUser).values({
      id: userId,
      name,
      email,
      passwordHash,
      role,
      isActive: true,
    });

    const session = await createUserSession(userId);
    const response = NextResponse.json(
      {
        user: {
          id: userId,
          name,
          email,
          role,
        },
      },
      { status: 201 }
    );
    attachSessionCookie(response, session.token, session.expiresAt);
    return response;
  } catch (error) {
    console.error("POST /api/auth/register failed:", error);
    return NextResponse.json(
      { error: "Failed to create account" },
      { status: 500 }
    );
  }
}
