import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { requireAdminUser } from "@/lib/auth/rbac";
import { getDb } from "@/lib/db";
import { AppUser, MockInterview } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const guard = await requireAdminUser();
    if (!guard.ok) return guard.response;

    const db = getDb();
    const [users, interviews] = await Promise.all([
      db
        .select({
          id: AppUser.id,
          name: AppUser.name,
          email: AppUser.email,
          role: AppUser.role,
          isActive: AppUser.isActive,
          createdAt: AppUser.createdAt,
        })
        .from(AppUser)
        .orderBy(desc(AppUser.createdAt)),
      db.select({ userId: MockInterview.userId }).from(MockInterview),
    ]);

    const interviewCounts = new Map<string, number>();
    for (const row of interviews) {
      if (!row.userId) continue;
      interviewCounts.set(row.userId, (interviewCounts.get(row.userId) ?? 0) + 1);
    }

    return NextResponse.json({
      users: users.map((u) => ({
        ...u,
        interviewCount: interviewCounts.get(u.id) ?? 0,
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/users failed:", error);
    return NextResponse.json(
      { error: "Failed to load users" },
      { status: 500 }
    );
  }
}
