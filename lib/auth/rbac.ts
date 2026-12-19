import "server-only";
import { NextResponse } from "next/server";
import { getSessionUser, type AuthUser } from "@/lib/auth/session";
import type { UserRole } from "@/lib/db/schema";

export type RbacPermission =
  | "documents:manage_global"
  | "observability:read_platform"
  | "admin:manage_users";

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<RbacPermission>> = {
  user: new Set<RbacPermission>(),
  admin: new Set<RbacPermission>([
    "documents:manage_global",
    "observability:read_platform",
    "admin:manage_users",
  ]),
};

export function hasPermission(
  role: UserRole,
  permission: RbacPermission
): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export async function requireAuthUser(): Promise<
  | { ok: true; user: AuthUser }
  | { ok: false; response: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true, user };
}

export async function requireAdminUser(): Promise<
  | { ok: true; user: AuthUser }
  | { ok: false; response: NextResponse }
> {
  const auth = await requireAuthUser();
  if (!auth.ok) return auth;

  if (auth.user.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: administrator access required" },
        { status: 403 }
      ),
    };
  }

  return auth;
}
