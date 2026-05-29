import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { ApiResponse } from "@/types";

export const GET = requireAdmin(async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    const docId = searchParams.get("docId");
    const versionId = searchParams.get("versionId");

    if (!docId && !versionId) {
      const allDocs = await prisma.knowledgeDoc.findMany({
        where: { status: "PUBLISHED" },
        include: { currentVersion: true },
      });

      const stats = [];
      for (const doc of allDocs) {
        if (!doc.currentVersionId) continue;
        
        const totalTasks = await prisma.readTask.count({
          where: { docId: doc.id, versionId: doc.currentVersionId },
        });
        
        const completedTasks = await prisma.readTask.count({
          where: { docId: doc.id, versionId: doc.currentVersionId, isCompleted: true },
        });

        stats.push({
          docId: doc.id,
          title: doc.title,
          version: doc.currentVersion?.version || 1,
          versionId: doc.currentVersionId,
          total: totalTasks,
          completed: completedTasks,
          readRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
        });
      }

      return NextResponse.json<ApiResponse<typeof stats>>({
        success: true,
        data: stats,
      });
    }

    const where: Record<string, string> = {};
    if (docId) where.docId = docId;
    if (versionId) where.versionId = versionId;

    const totalTasks = await prisma.readTask.count({ where });
    const completedTasks = await prisma.readTask.count({
      where: { ...where, isCompleted: true },
    });

    const doc = docId ? await prisma.knowledgeDoc.findUnique({
      where: { id: docId },
      include: { currentVersion: true },
    }) : null;

    const stats = {
      docId,
      versionId,
      title: doc?.title,
      version: doc?.currentVersion?.version,
      total: totalTasks,
      completed: completedTasks,
      readRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
    };

    return NextResponse.json<ApiResponse<typeof stats>>({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error("获取阅读统计错误:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "服务器内部错误" },
      { status: 500 }
    );
  }
});
