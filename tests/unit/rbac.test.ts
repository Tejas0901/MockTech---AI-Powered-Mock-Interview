import { beforeEach, describe, expect, it, vi } from "vitest";

const getSessionUserMock = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

import {
  hasPermission,
  requireAdminUser,
  requireAuthUser,
} from "@/lib/auth/rbac";
import { GET as getObservability } from "@/app/api/observability/route";

describe("RBAC permissions and server guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps granular permissions for user vs admin roles", () => {
    expect(hasPermission("user", "documents:manage_global")).toBe(false);
    expect(hasPermission("user", "observability:read_platform")).toBe(false);
    expect(hasPermission("user", "admin:manage_users")).toBe(false);

    expect(hasPermission("admin", "documents:manage_global")).toBe(true);
    expect(hasPermission("admin", "observability:read_platform")).toBe(true);
    expect(hasPermission("admin", "admin:manage_users")).toBe(true);
  });

  it("rejects unauthenticated callers with 401", async () => {
    getSessionUserMock.mockResolvedValue(null);

    const auth = await requireAuthUser();
    expect(auth.ok).toBe(false);
    if (!auth.ok) expect(auth.response.status).toBe(401);

    const admin = await requireAdminUser();
    expect(admin.ok).toBe(false);
    if (!admin.ok) expect(admin.response.status).toBe(401);
  });

  it("blocks normal users from admin-only guards and platform telemetry with 403", async () => {
    getSessionUserMock.mockResolvedValue({
      id: "user-1",
      name: "Standard User",
      email: "user@mocktech.dev",
      role: "user",
      sessionId: "sess-1",
    });

    const adminGuard = await requireAdminUser();
    expect(adminGuard.ok).toBe(false);
    if (!adminGuard.ok) expect(adminGuard.response.status).toBe(403);

    const obsRes = await getObservability(
      new Request("http://localhost/api/observability?scope=platform")
    );
    expect(obsRes.status).toBe(403);
  });

  it("allows admin users past requireAdminUser", async () => {
    getSessionUserMock.mockResolvedValue({
      id: "admin-1",
      name: "Admin User",
      email: "admin@mocktech.dev",
      role: "admin",
      sessionId: "sess-2",
    });

    const adminGuard = await requireAdminUser();
    expect(adminGuard.ok).toBe(true);
    if (adminGuard.ok) {
      expect(adminGuard.user.role).toBe("admin");
    }
  });
});
