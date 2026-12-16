import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getUserTelemetrySummary } from "@/lib/observability/telemetry";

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

export async function GET() {
  try {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const telemetry = await getUserTelemetrySummary(userId);
    const latestEval = readLatestEvalReport();

    return NextResponse.json({ telemetry, latestEval });
  } catch (error) {
    console.error("GET /api/observability failed:", error);
    return NextResponse.json(
      { error: "Failed to load observability telemetry" },
      { status: 500 }
    );
  }
}
