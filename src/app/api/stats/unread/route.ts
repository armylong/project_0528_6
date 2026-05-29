import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { ApiResponse } from "@/types";

export const GET = requireAdmin(async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    const docId = searchParams.get("docId");
    const versionId = searchParams.get("versionId");

    if (!docId || !versionId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "文档ID和版本ID不能为空" },
        { status: 400 }
      );
    }

    const unreadTasks = await prisma.readTask.findMany({
      where: {
        docId,
        versionId,
        isCompleted: false,
      },
      include: {
        user: {
          include: {
            department: true,
          },
        },
      },
      orderBy: {
        assignedAt: "desc",
      },
    });

    const unreadUsers = unreadTasks.map((task) => ({
      taskId: task.id,
      userId: task.user.id,
      username: task.user.username,
      name: task.user.name,
      email: task.user.email,
      departmentId: task.user.departmentId,
      departmentName: task.user.department?.name,
      assignedAt: task.assignedAt,
    }));

    const doc = await prisma.knowledgeDoc.findUnique({
      where: { id: docId },
      include: { currentVersion: true },
    });

    return NextResponse.json<ApiResponse<{
      docId: string;
      versionId: string;
      title: string | null;
      version: number | null;
      total: number;
      unread: number;
      users: typeof unreadUsers;
    }>>({
      success: true,
      data: {
        docId,
        versionId,
        title: doc?.title || null,
        version: doc?.currentVersion?.version || null,
        total: unreadTasks.length + (await prisma.readTask.count({
          where: { docId, versionId, isCompleted: true },
        })),
        unread: unreadTasks.length,
        users: unreadUsers,
      },
    });
  } catch (error) {
    console.error("获取未读名单错误:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "服务器内部错误" },
      { status: 500 }
    );
  }
});
