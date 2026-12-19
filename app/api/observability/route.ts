import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth/rbac";
import { getSessionUser } from "@/lib/auth/session";
import {
  getPlatformTelemetrySummary,
  getUserTelemetrySummary,
} from "@/lib/observability/telemetry";

export const dynamic = "force-dynamic";

function readLatestEvalReport(): Record<string, unknown> | null {
  try {
    const reportPath = path.join(
      process.cwd(),
      "evals",
      "results",
      "latest.json"
    );
    if (!fs.existsSync(reportPath)) return null;
    const raw = fs.readFileSync(reportPath, "utf8");
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const requestedScope = searchParams.get("scope");
    const isPlatformScope = requestedScope === "platform";

    if (
      isPlatformScope &&
      !hasPermission(user.role, "observability:read_platform")
    ) {
      return NextResponse.json(
        { error: "Forbidden: admin role required for platform telemetry" },
        { status: 403 }
      );
    }

    const latestEval = readLatestEvalReport();

    if (isPlatformScope) {
      const platform = await getPlatformTelemetrySummary();
      return NextResponse.json({
        scope: "platform" as const,
        userRole: user.role,
        telemetry: platform.telemetry,
        platformStats: platform.platformStats,
        latestEval,
      });
    }

    const telemetry = await getUserTelemetrySummary(user.id);
    return NextResponse.json({
      scope: "personal" as const,
      userRole: user.role,
      telemetry,
      platformStats: null,
      latestEval,
    });
  } catch (error) {
    console.error("GET /api/observability failed:", error);
    return NextResponse.json(
      { error: "Failed to load observability telemetry" },
      { status: 500 }
    );
  }
}
