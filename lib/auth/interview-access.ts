import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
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
  const user = await currentUser();
  if (!user) {
    return { primaryEmail: null, allEmails: [] };
  }

  const rawEmails = user.emailAddresses
    .map((e) => e.emailAddress)
    .filter(Boolean);

  const allEmails = Array.from(
    new Set([...rawEmails, ...rawEmails.map((email) => email.toLowerCase())])
  );

  const primaryEmail =
    user.primaryEmailAddress?.emailAddress ?? rawEmails[0] ?? null;

  return { primaryEmail, allEmails };
}

/**
 * Authorize access to a specific MockInterview by mockId.
 * New records match directly on Clerk userId; legacy records without userId
 * fall back to matching verified email against createdBy and backfill userId.
 */
export async function getAuthorizedInterview(
  mockId: string
): Promise<AuthorizedInterviewResult> {
  const { userId } = auth();
  if (!userId) {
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

  if (interview.userId) {
    if (interview.userId !== userId) {
      return { ok: false, status: 403, error: "Forbidden" };
    }
    return {
      ok: true,
      interview,
      userId,
      primaryEmail: interview.createdBy,
    };
  }

  const { primaryEmail, allEmails } = await getCurrentUserEmails();
  const ownerEmail = interview.createdBy.toLowerCase();
  const matchesOwner = allEmails.some(
    (email) => email.toLowerCase() === ownerEmail
  );

  if (!matchesOwner) {
    return { ok: false, status: 403, error: "Forbidden" };
  }

  // Backfill Clerk userId onto legacy rows once verified.
  await db
    .update(MockInterview)
    .set({ userId })
    .where(
      and(eq(MockInterview.id, interview.id), isNull(MockInterview.userId))
    );

  return {
    ok: true,
    interview: { ...interview, userId },
    userId,
    primaryEmail: primaryEmail ?? interview.createdBy,
  };
}

export async function listAuthorizedInterviews(
  userId: string
): Promise<MockInterviewRow[]> {
  const db = getDb();
  const { allEmails } = await getCurrentUserEmails();

  const ownershipFilter =
    allEmails.length > 0
      ? or(
          eq(MockInterview.userId, userId),
          and(
            isNull(MockInterview.userId),
            inArray(MockInterview.createdBy, allEmails)
          )
        )
      : eq(MockInterview.userId, userId);

  return db
    .select()
    .from(MockInterview)
    .where(ownershipFilter)
    .orderBy(desc(MockInterview.id));
}
