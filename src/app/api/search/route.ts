import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiResponse, KnowledgeDoc } from "@/types";

export const GET = requireAuth(async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q");

    if (!q || q.trim().length === 0) {
      return NextResponse.json<ApiResponse<KnowledgeDoc[]>>({
        success: true,
        data: [],
      });
    }

    const searchTerm = `%${q}%`;

    const docs = await prisma.$queryRaw`
      SELECT DISTINCT kd.*, 
             dv.id as "currentVersionId",
             dv.version as "currentVersion_version",
             dv.title as "currentVersion_title",
             dv.content as "currentVersion_content",
             dv."publishedAt" as "currentVersion_publishedAt",
             dv."publishedById" as "currentVersion_publishedById"
      FROM "knowledge_doc" kd
      LEFT JOIN "doc_version" dv ON kd."currentVersionId" = dv.id
      WHERE kd.status = 'PUBLISHED'
        AND (
          kd.title ILIKE ${searchTerm}
          OR kd.summary ILIKE ${searchTerm}
          OR dv.content ILIKE ${searchTerm}
        )
      ORDER BY kd."updatedAt" DESC
    `;

    const typedDocs = docs as Array<Record<string, unknown>>;

    const response: KnowledgeDoc[] = typedDocs.map((doc) => ({
      id: doc.id as string,
      title: doc.title as string,
      summary: doc.summary as string | null,
      status: doc.status as "DRAFT" | "PUBLISHED",
      currentVersionId: doc.currentVersionId as string | null,
      createdById: doc.createdById as string,
      publishScope: doc.publishScope as "ALL" | "DEPARTMENT" | null,
      currentVersion: doc.currentVersionId ? {
        id: doc.currentVersionId as string,
        docId: doc.id as string,
        version: doc.currentVersion_version as number,
        title: doc.currentVersion_title as string,
        content: doc.currentVersion_content as string,
        publishedAt: doc.currentVersion_publishedAt ? new Date(doc.currentVersion_publishedAt as string) : null,
        publishedById: doc.currentVersion_publishedById as string | null,
      } : undefined,
    }));

    return NextResponse.json<ApiResponse<KnowledgeDoc[]>>({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("搜索制度错误:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "服务器内部错误" },
      { status: 500 }
    );
  }
});
