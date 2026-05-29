import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiResponse, ConfirmReadRequest, ReadReceipt } from "@/types";

export const POST = requireAuth(async (request: NextRequest, user) => {
  try {
    const body: ConfirmReadRequest = await request.json();
    const { docId, versionId } = body;

    if (!docId || !versionId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "文档ID和版本ID不能为空" },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const existingReceipt = await tx.readReceipt.findUnique({
        where: {
          userId_docId_versionId: {
            userId: user.id,
            docId,
            versionId,
          },
        },
      });

      if (existingReceipt) {
        return { receipt: existingReceipt, isNew: false };
      }

      const receipt = await tx.readReceipt.create({
        data: {
          userId: user.id,
          docId,
          versionId,
        },
      });

      await tx.readTask.updateMany({
        where: {
          userId: user.id,
          docId,
          versionId,
        },
        data: {
          isCompleted: true,
          completedAt: new Date(),
        },
      });

      await tx.auditLog.create({
        data: {
          action: "CONFIRM_READ",
          actorId: user.id,
          actorName: user.name,
          targetType: "READ_RECEIPT",
          targetId: receipt.id,
          details: JSON.stringify({
            docId,
            versionId,
          }),
        },
      });

      return { receipt, isNew: true };
    });

    const response: ReadReceipt = {
      id: result.receipt.id,
      userId: result.receipt.userId,
      docId: result.receipt.docId,
      versionId: result.receipt.versionId,
      confirmedAt: result.receipt.confirmedAt,
    };

    return NextResponse.json<ApiResponse<ReadReceipt & { isNew: boolean }>>({
      success: true,
      data: {
        ...response,
        isNew: result.isNew,
      },
    });
  } catch (error) {
    console.error("确认阅读错误:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "服务器内部错误" },
      { status: 500 }
    );
  }
});
