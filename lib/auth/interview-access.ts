import "server-only";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { MockInterview, type MockInterviewRow } from "@/lib/db/schema";

export type AuthorizedInterviewResult =
  | {
      ok: true;
      interview: MockInterviewRow;
      userId: string;
      primaryEmail: string | null;
    }
  | {
      ok: false;
      status: 401 | 403 | 404;
      error: string;
    };

export async function getCurrentUserEmails(): Promise<{
  primaryEmail: string | null;
  allEmails: string[];
}> {
  const user = await getSessionUser();
  if (!user) {
    return { primaryEmail: null, allEmails: [] };
  }

  return {
    primaryEmail: user.email,
    allEmails: [user.email, user.email.toLowerCase()],
  };
}

/**
 * Authorize access to a specific MockInterview by mockId using the authenticated
 * manual user session.
 */
export async function getAuthorizedInterview(
  mockId: string
): Promise<AuthorizedInterviewResult> {
  const user = await getSessionUser();
  if (!user) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(MockInterview)
    .where(eq(MockInterview.mockId, mockId))
    .limit(1);

  const interview = rows[0];
  if (!interview) {
    return { ok: false, status: 404, error: "Interview not found" };
  }

  if (interview.userId !== user.id) {
    return { ok: false, status: 403, error: "Forbidden" };
  }

  return {
    ok: true,
    interview,
    userId: user.id,
    primaryEmail: user.email,
  };
}

export async function listAuthorizedInterviews(
  userId: string
): Promise<MockInterviewRow[]> {
  const db = getDb();
  return db
    .select()
    .from(MockInterview)
    .where(eq(MockInterview.userId, userId))
    .orderBy(desc(MockInterview.id));
}
