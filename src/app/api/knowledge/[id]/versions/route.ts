import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiResponse, DocVersion } from "@/types";

export const GET = requireAuth(async (request: NextRequest, _user, params) => {
  try {
    const docId = params?.id as string;

    if (!docId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "文档ID不能为空" },
        { status: 400 }
      );
    }

    const versions = await prisma.docVersion.findMany({
      where: { docId },
      orderBy: { version: "desc" },
    });

    const response: DocVersion[] = versions.map((v) => ({
      id: v.id,
      docId: v.docId,
      version: v.version,
      title: v.title,
      content: v.content,
      publishedAt: v.publishedAt,
      publishedById: v.publishedById,
    }));

    return NextResponse.json<ApiResponse<DocVersion[]>>({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("获取版本列表错误:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "服务器内部错误" },
      { status: 500 }
    );
  }
});
