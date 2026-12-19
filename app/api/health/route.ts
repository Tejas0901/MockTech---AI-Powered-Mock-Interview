import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    const extRes = await db.execute(
      sql`SELECT extname FROM pg_extension WHERE extname = 'vector'`
    );
    const hasVector = extRes.rows.length > 0;

    return NextResponse.json({
      status: "ok",
      database: "connected",
      pgvector: hasVector,
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("GET /api/health failed:", error);
    return NextResponse.json(
      {
        status: "degraded",
        database: "unreachable",
        latencyMs: Date.now() - startedAt,
      },
      { status: 503 }
    );
  }
}
