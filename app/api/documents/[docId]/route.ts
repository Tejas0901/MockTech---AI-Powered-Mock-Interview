import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { KnowledgeDocument } from "@/lib/db/schema";

export async function DELETE(
  _request: Request,
  context: { params: { docId: string } }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = user.id;

    const db = getDb();
    const rows = await db
      .select({
        id: KnowledgeDocument.id,
        userId: KnowledgeDocument.userId,
        isGlobal: KnowledgeDocument.isGlobal,
      })
      .from(KnowledgeDocument)
      .where(eq(KnowledgeDocument.docId, context.params.docId))
      .limit(1);

    const doc = rows[0];
    if (!doc) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    if (doc.isGlobal || doc.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await db
      .delete(KnowledgeDocument)
      .where(eq(KnowledgeDocument.id, doc.id));

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/documents/[docId] failed:", error);
    return NextResponse.json(
      { error: "Failed to delete document" },
      { status: 500 }
    );
  }
}
