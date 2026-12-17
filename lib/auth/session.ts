import "server-only";
import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { AppUser, UserSession } from "@/lib/db/schema";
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
  sessionId: string;
}

export async function createUserSession(userId: string): Promise<{
  sessionId: string;
  token: string;
  expiresAt: Date;
}> {
  const db = getDb();
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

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
 * Validate the signed cookie and confirm the backing database session has not
 * expired or been revoked.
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
      sessionId: UserSession.id,
    })
    .from(UserSession)
    .innerJoin(AppUser, eq(UserSession.userId, AppUser.id))
    .where(
      and(
        eq(UserSession.id, payload.sid),
        eq(UserSession.userId, payload.uid),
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
