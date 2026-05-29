import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, requireAdmin } from "@/lib/auth";
import { ApiResponse, CreateDraftRequest, KnowledgeDoc } from "@/types";
import { DocStatus, PublishScope } from "@prisma/client";

export const GET = requireAuth(async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") as DocStatus | null;
    const scope = searchParams.get("scope") as PublishScope | null;

    const where: Record<string, unknown> = {};
    if (status) {
      where.status = status;
    }
    if (scope) {
      where.publishScope = scope;
    }

    const docs = await prisma.knowledgeDoc.findMany({
      where,
      include: {
        createdBy: true,
        currentVersion: true,
      },
      orderBy: {
        updatedAt: "desc",
      },
    });

    const response: KnowledgeDoc[] = docs.map((doc) => ({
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
    }));

    return NextResponse.json<ApiResponse<KnowledgeDoc[]>>({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("获取知识列表错误:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "服务器内部错误" },
      { status: 500 }
    );
  }
});

export const POST = requireAdmin(async (request: NextRequest, user) => {
  try {
    const body: CreateDraftRequest = await request.json();
    const { title, content, summary } = body;

    if (!title || !content) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "标题和内容不能为空" },
        { status: 400 }
      );
    }

    const doc = await prisma.$transaction(async (tx) => {
      const newDoc = await tx.knowledgeDoc.create({
        data: {
          title,
          summary: summary || null,
          status: DocStatus.DRAFT,
          createdById: user.id,
        },
      });

      await tx.docVersion.create({
        data: {
          docId: newDoc.id,
          version: 1,
          title,
          content,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "CREATE_DRAFT",
          actorId: user.id,
          actorName: user.name,
          targetType: "KNOWLEDGE_DOC",
          targetId: newDoc.id,
          details: JSON.stringify({ title }),
        },
      });

      return newDoc;
    });

    const response: KnowledgeDoc = {
      id: doc.id,
      title: doc.title,
      summary: doc.summary,
      status: doc.status,
      currentVersionId: doc.currentVersionId,
      createdById: doc.createdById,
      publishScope: doc.publishScope,
    };

    return NextResponse.json<ApiResponse<KnowledgeDoc>>({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("创建草稿错误:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "服务器内部错误" },
      { status: 500 }
    );
  }
});
