import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { ApiResponse, PublishDocRequest, KnowledgeDoc } from "@/types";
import { DocStatus, PublishScope } from "@prisma/client";

export const POST = requireAdmin(async (request: NextRequest, user, params) => {
  try {
    const docId = params?.id as string;
    const body: PublishDocRequest = await request.json();
    const { title, content, scope, departmentId } = body;

    if (!docId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "文档ID不能为空" },
        { status: 400 }
      );
    }

    if (!scope) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "发布范围不能为空" },
        { status: 400 }
      );
    }

    if (scope === PublishScope.DEPARTMENT && !departmentId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "部门发布需要指定部门ID" },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const existingDoc = await tx.knowledgeDoc.findUnique({
        where: { id: docId },
        include: { versions: { orderBy: { version: "desc" } } },
      });

      if (!existingDoc) {
        throw new Error("文档不存在");
      }

      const latestVersion = existingDoc.versions[0];
      const newVersionNumber = latestVersion ? latestVersion.version + 1 : 1;

      const publishTitle = title || existingDoc.title;
      const publishContent = content || (latestVersion?.content || "");

      const newVersion = await tx.docVersion.create({
        data: {
          docId,
          version: newVersionNumber,
          title: publishTitle,
          content: publishContent,
          publishedAt: new Date(),
          publishedById: user.id,
        },
      });

      const updatedDoc = await tx.knowledgeDoc.update({
        where: { id: docId },
        data: {
          title: publishTitle,
          status: DocStatus.PUBLISHED,
          currentVersionId: newVersion.id,
          publishScope: scope,
        },
        include: {
          currentVersion: true,
        },
      });

      let targetUsers: { id: string }[] = [];
      if (scope === PublishScope.ALL) {
        targetUsers = await tx.userAccount.findMany({
          select: { id: true },
          where: { role: "EMPLOYEE" },
        });
      } else if (scope === PublishScope.DEPARTMENT && departmentId) {
        targetUsers = await tx.userAccount.findMany({
          select: { id: true },
          where: {
            departmentId,
            role: "EMPLOYEE",
          },
        });
      }

      for (const targetUser of targetUsers) {
        await tx.readTask.upsert({
          where: {
            docId_versionId_userId: {
              docId,
              versionId: newVersion.id,
              userId: targetUser.id,
            },
          },
          update: {},
          create: {
            docId,
            versionId: newVersion.id,
            userId: targetUser.id,
            scope,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          action: "PUBLISH_DOC",
          actorId: user.id,
          actorName: user.name,
          targetType: "KNOWLEDGE_DOC",
          targetId: docId,
          details: JSON.stringify({
            version: newVersionNumber,
            scope,
            departmentId: departmentId || null,
            userCount: targetUsers.length,
          }),
        },
      });

      return { updatedDoc, newVersion, userCount: targetUsers.length };
    });

    const response: KnowledgeDoc = {
      id: result.updatedDoc.id,
      title: result.updatedDoc.title,
      summary: result.updatedDoc.summary,
      status: result.updatedDoc.status,
      currentVersionId: result.updatedDoc.currentVersionId,
      createdById: result.updatedDoc.createdById,
      publishScope: result.updatedDoc.publishScope,
      currentVersion: result.updatedDoc.currentVersion ? {
        id: result.updatedDoc.currentVersion.id,
        docId: result.updatedDoc.currentVersion.docId,
        version: result.updatedDoc.currentVersion.version,
        title: result.updatedDoc.currentVersion.title,
        content: result.updatedDoc.currentVersion.content,
        publishedAt: result.updatedDoc.currentVersion.publishedAt,
        publishedById: result.updatedDoc.currentVersion.publishedById,
      } : undefined,
    };

    return NextResponse.json<ApiResponse<KnowledgeDoc & { userCount: number }>>({
      success: true,
      data: {
        ...response,
        userCount: result.userCount,
      },
    });
  } catch (error) {
    console.error("发布制度错误:", error);
    const message = error instanceof Error ? error.message : "服务器内部错误";
    return NextResponse.json<ApiResponse>(
      { success: false, error: message },
      { status: 500 }
    );
  }
});
