import { NextRequest, NextResponse } from "next/server";
import prisma from "./prisma";
import { User } from "@/types";

const JWT_SECRET = process.env.NEXTAUTH_SECRET || "your-secret-key-here";

export function generateToken(userId: string): string {
  return Buffer.from(`${userId}:${Date.now()}`).toString("base64");
}

export function parseToken(token: string): string | null {
  try {
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const [userId, timestamp] = decoded.split(":");
    const tokenAge = Date.now() - parseInt(timestamp);
    if (tokenAge > 24 * 60 * 60 * 1000) {
      return null;
    }
    return userId;
  } catch {
    return null;
  }
}

export async function getCurrentUser(request: NextRequest): Promise<User | null> {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.replace("Bearer ", "");
  
  if (!token) {
    return null;
  }
  
  const userId = parseToken(token);
  if (!userId) {
    return null;
  }
  
  const user = await prisma.userAccount.findUnique({
    where: { id: userId },
    include: { department: true },
  });
  
  if (!user) {
    return null;
  }
  
  return {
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
  };
}

export function requireAuth(
  handler: (request: NextRequest, user: User, params?: Record<string, string | string[]>) => Promise<NextResponse>
) {
  return async (request: NextRequest, context?: { params: Record<string, string | string[]> }) => {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "未授权" }, { status: 401 });
    }
    return handler(request, user, context?.params);
  };
}

export function requireAdmin(
  handler: (request: NextRequest, user: User, params?: Record<string, string | string[]>) => Promise<NextResponse>
) {
  return requireAuth(async (request, user, params) => {
    if (user.role !== "ADMIN") {
      return NextResponse.json({ success: false, error: "需要管理员权限" }, { status: 403 });
    }
    return handler(request, user, params);
  });
}
