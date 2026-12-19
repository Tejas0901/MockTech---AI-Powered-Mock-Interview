import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth/rbac";
import { getDb } from "@/lib/db";
import { AppUser, UserSession } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

const updateUserSchema = z
  .object({
    role: z.enum(["user", "admin"]).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (value) => value.role !== undefined || value.isActive !== undefined,
    { message: "Provide role or isActive to update" }
  );

export async function PATCH(
  request: Request,
  context: { params: { userId: string } }
) {
  try {
    const guard = await requireAdminUser();
    if (!guard.ok) return guard.response;

    const targetUserId = context.params.userId;
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid update payload",
        },
        { status: 400 }
      );
    }

    if (targetUserId === guard.user.id) {
      if (parsed.data.role && parsed.data.role !== "admin") {
        return NextResponse.json(
          { error: "You cannot remove your own admin role." },
          { status: 400 }
        );
      }
      if (parsed.data.isActive === false) {
        return NextResponse.json(
          { error: "You cannot suspend your own active account." },
          { status: 400 }
        );
      }
    }

    const db = getDb();
    const updatePayload: {
      role?: "user" | "admin";
      isActive?: boolean;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };
    if (parsed.data.role !== undefined) {
      updatePayload.role = parsed.data.role;
    }
    if (parsed.data.isActive !== undefined) {
      updatePayload.isActive = parsed.data.isActive;
    }

    const updated = await db
      .update(AppUser)
      .set(updatePayload)
      .where(eq(AppUser.id, targetUserId))
      .returning({
        id: AppUser.id,
        name: AppUser.name,
        email: AppUser.email,
        role: AppUser.role,
        isActive: AppUser.isActive,
        createdAt: AppUser.createdAt,
      });

    if (updated.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Revoke active sessions immediately when an account is suspended.
    if (parsed.data.isActive === false) {
      await db
        .delete(UserSession)
        .where(eq(UserSession.userId, targetUserId));
    }

    return NextResponse.json({ user: updated[0] });
  } catch (error) {
    console.error("PATCH /api/admin/users/[userId] failed:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}
