import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { generateToken } from "@/lib/auth";
import { LoginRequest, ApiResponse, LoginResponse } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body: LoginRequest = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "用户名和密码不能为空" },
        { status: 400 }
      );
    }

    const user = await prisma.userAccount.findUnique({
      where: { username },
      include: { department: true },
    });

    if (!user) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "用户名或密码错误" },
        { status: 401 }
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "用户名或密码错误" },
        { status: 401 }
      );
    }

    const token = generateToken(user.id);

    const response: LoginResponse = {
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.role,
        departmentId: user.departmentId,
        department: user.department ? {
          id: user.department.id,
          name: user.department.name,
          description: user.department.description,
        } : undefined,
      },
      token,
    };

    await prisma.auditLog.create({
      data: {
        action: "LOGIN",
        actorId: user.id,
        actorName: user.name,
        targetType: "USER",
        targetId: user.id,
        details: JSON.stringify({ action: "用户登录" }),
      },
    });

    return NextResponse.json<ApiResponse<LoginResponse>>({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("登录错误:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "服务器内部错误" },
      { status: 500 }
    );
  }
}
