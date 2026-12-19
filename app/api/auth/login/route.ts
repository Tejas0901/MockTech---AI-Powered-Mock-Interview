import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { verifyPassword } from "@/lib/auth/password";
import { attachSessionCookie, createUserSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { AppUser } from "@/lib/db/schema";
import { enforceUserRateLimit } from "@/lib/security/http-rate-limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { loginInputSchema } from "@/lib/validations/auth";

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
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const parsed = loginInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid email or password",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const limited = await enforceUserRateLimit(
      `${getClientIp(request)}:${email}`,
      RATE_LIMITS.authLogin
    );
    if (limited) return limited;

    const db = getDb();
    const rows = await db
      .select({
        id: AppUser.id,
        name: AppUser.name,
        email: AppUser.email,
        role: AppUser.role,
        isActive: AppUser.isActive,
        passwordHash: AppUser.passwordHash,
      })
      .from(AppUser)
      .where(eq(AppUser.email, email))
      .limit(1);

    const user = rows[0];
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "This account is suspended. Contact an administrator." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const session = await createUserSession(user.id);
    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
    attachSessionCookie(response, session.token, session.expiresAt);
    return response;
  } catch (error) {
    console.error("POST /api/auth/login failed:", error);
    return NextResponse.json(
      { error: "Failed to sign in" },
      { status: 500 }
    );
  }
}
