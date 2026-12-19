import "server-only";
import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { and, eq, gt, lt } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { AppUser, UserSession, type UserRole } from "@/lib/db/schema";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth/token";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  sessionId: string;
}

export async function createUserSession(userId: string): Promise<{
  sessionId: string;
  token: string;
  expiresAt: Date;
}> {
  const db = getDb();
  const sessionId = randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);

  // Opportunistically prune expired sessions to keep the table compact.
  await db
    .delete(UserSession)
    .where(lt(UserSession.expiresAt, now))
    .catch(() => {});

  await db.insert(UserSession).values({
    id: sessionId,
    userId,
    expiresAt,
  });

  const token = await signSessionToken({
    sid: sessionId,
    uid: userId,
    exp: Math.floor(expiresAt.getTime() / 1000),
  });

  return { sessionId, token, expiresAt };
}

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: Date
): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Validate the signed cookie and confirm the backing database session and user
 * account are active and unexpired.
 */
export async function getSessionUser(): Promise<AuthUser | null> {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const db = getDb();
  const rows = await db
    .select({
      id: AppUser.id,
      name: AppUser.name,
      email: AppUser.email,
      role: AppUser.role,
      sessionId: UserSession.id,
    })
    .from(UserSession)
    .innerJoin(AppUser, eq(UserSession.userId, AppUser.id))
    .where(
      and(
        eq(UserSession.id, payload.sid),
        eq(UserSession.userId, payload.uid),
        eq(AppUser.isActive, true),
        gt(UserSession.expiresAt, new Date())
      )
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function revokeCurrentSession(): Promise<void> {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return;

  const db = getDb();
  await db.delete(UserSession).where(eq(UserSession.id, payload.sid));
}
