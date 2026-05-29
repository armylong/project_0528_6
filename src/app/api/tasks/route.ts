import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiResponse, ReadTask } from "@/types";

export const GET = requireAuth(async (request: NextRequest, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const isCompleted = searchParams.get("isCompleted");

    const where: Record<string, unknown> = {
      userId: user.id,
    };

    if (isCompleted !== null) {
      where.isCompleted = isCompleted === "true";
    }

    const tasks = await prisma.readTask.findMany({
      where,
      include: {
        doc: true,
        version: true,
      },
      orderBy: {
        assignedAt: "desc",
      },
    });

    const response: ReadTask[] = tasks.map((task) => ({
      id: task.id,
      docId: task.docId,
      versionId: task.versionId,
      userId: task.userId,
      scope: task.scope,
      assignedAt: task.assignedAt,
      isCompleted: task.isCompleted,
      completedAt: task.completedAt,
      doc: task.doc ? {
        id: task.doc.id,
        title: task.doc.title,
        summary: task.doc.summary,
        status: task.doc.status,
        currentVersionId: task.doc.currentVersionId,
        createdById: task.doc.createdById,
        publishScope: task.doc.publishScope,
      } : undefined,
      version: task.version ? {
        id: task.version.id,
        docId: task.version.docId,
        version: task.version.version,
        title: task.version.title,
        content: task.version.content,
        publishedAt: task.version.publishedAt,
        publishedById: task.version.publishedById,
      } : undefined,
    }));

    return NextResponse.json<ApiResponse<ReadTask[]>>({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("获取我的阅读任务错误:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "服务器内部错误" },
      { status: 500 }
    );
  }
});
