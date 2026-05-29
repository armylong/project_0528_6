import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiResponse, KnowledgeDoc } from "@/types";

export const GET = requireAuth(async (request: NextRequest, _user, params) => {
  try {
    const id = params?.id as string;
    
    if (!id) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "文档ID不能为空" },
        { status: 400 }
      );
    }

    const doc = await prisma.knowledgeDoc.findUnique({
      where: { id },
      include: {
        createdBy: true,
        currentVersion: true,
        versions: {
          orderBy: { version: "desc" },
        },
      },
    });

    if (!doc) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "文档不存在" },
        { status: 404 }
      );
    }

    const response: KnowledgeDoc = {
      id: doc.id,
      title: doc.title,
      summary: doc.summary,
      status: doc.status,
      currentVersionId: doc.currentVersionId,
      createdById: doc.createdById,
      publishScope: doc.publishScope,
      currentVersion: doc.currentVersion ? {
        id: doc.currentVersion.id,
        docId: doc.currentVersion.docId,
        version: doc.currentVersion.version,
        title: doc.currentVersion.title,
        content: doc.currentVersion.content,
        publishedAt: doc.currentVersion.publishedAt,
        publishedById: doc.currentVersion.publishedById,
      } : undefined,
      versions: doc.versions.map((v) => ({
        id: v.id,
        docId: v.docId,
        version: v.version,
        title: v.title,
        content: v.content,
        publishedAt: v.publishedAt,
        publishedById: v.publishedById,
      })),
    };

    return NextResponse.json<ApiResponse<KnowledgeDoc>>({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("获取制度详情错误:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "服务器内部错误" },
      { status: 500 }
    );
  }
});
