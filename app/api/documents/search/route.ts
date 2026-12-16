import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { retrieveHybridContext } from "@/lib/rag/retriever";
import { searchKnowledgeInputSchema } from "@/lib/validations/interview";

export async function POST(request: Request) {
  try {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const parsed = searchKnowledgeInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid search query",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const response = await retrieveHybridContext({
      query: parsed.data.query,
      userId,
      docTypes: parsed.data.docTypes,
      docIds: parsed.data.docIds,
      topK: parsed.data.topK,
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error("POST /api/documents/search failed:", error);
    return NextResponse.json(
      { error: "Failed to search knowledge base" },
      { status: 500 }
    );
  }
}
