"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api";
import { BarChart3, Users, FileText, CheckCircle, Eye, User } from "lucide-react";

interface DocStats {
  docId: string;
  title: string;
  version: number;
  versionId: string;
  total: number;
  completed: number;
  readRate: number;
}

interface UnreadUser {
  taskId: string;
  userId: string;
  username: string;
  name: string;
  email: string | null;
  departmentId: string | null;
  departmentName: string | null;
  assignedAt: string;
}

export default function StatsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<DocStats[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocStats | null>(null);
  const [unreadUsers, setUnreadUsers] = useState<UnreadUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingUnread, setIsLoadingUnread] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.role !== "ADMIN") {
      router.push("/knowledge");
      return;
    }
    fetchStats();
  }, [user, router]);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const result = await apiClient.getReadRate();
      if (result.success && result.data) {
        setStats(result.data as DocStats[]);
      } else {
        setError(result.error || "获取统计数据失败");
      }
    } catch (err) {
      setError("获取统计数据失败，请稍后重试");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUnreadUsers = async (doc: DocStats) => {
    setIsLoadingUnread(true);
    setSelectedDoc(doc);
    try {
      const result = await apiClient.getUnreadList(doc.docId, doc.versionId);
      if (result.success && result.data) {
        const data = result.data as { users: UnreadUser[] };
        setUnreadUsers(data.users || []);
      }
    } catch (err) {
      console.error("获取未读名单失败:", err);
    } finally {
      setIsLoadingUnread(false);
    }
  };

  if (user?.role !== "ADMIN") {
    return null;
  }

  const totalDocs = stats.length;
  const totalTasks = stats.reduce((sum, s) => sum + s.total, 0);
  const totalCompleted = stats.reduce((sum, s) => sum + s.completed, 0);
  const overallRate = totalTasks > 0 ? (totalCompleted / totalTasks) * 100 : 0;

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">阅读统计</h1>
          <p className="text-muted-foreground mt-1">查看制度阅读确认情况和未读名单</p>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center">
                <FileText className="h-4 w-4 mr-1" />
                已发布制度
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{totalDocs}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center">
                <Users className="h-4 w-4 mr-1" />
                总任务数
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{totalTasks}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center">
                <CheckCircle className="h-4 w-4 mr-1" />
                已完成
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{totalCompleted}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center">
                <BarChart3 className="h-4 w-4 mr-1" />
                整体阅读率
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">{overallRate.toFixed(1)}%</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>制度阅读情况</CardTitle>
                <CardDescription>点击查看未读人员名单</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
                    <p className="text-muted-foreground text-sm">加载中...</p>
                  </div>
                ) : error ? (
                  <div className="text-center py-8">
                    <p className="text-destructive">{error}</p>
                    <Button variant="outline" className="mt-4" onClick={fetchStats}>
                      重试
                    </Button>
                  </div>
                ) : stats.length === 0 ? (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">暂无已发布的制度</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {stats.map((stat) => (
                      <div
                        key={stat.docId}
                        className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                          selectedDoc?.docId === stat.docId
                            ? "border-primary bg-primary/5"
                            : "hover:bg-muted/50"
                        }`}
                        onClick={() => fetchUnreadUsers(stat)}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h4 className="font-medium">{stat.title}</h4>
                            <p className="text-sm text-muted-foreground">版本 V{stat.version}</p>
                          </div>
                          <Eye className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                              已完成 {stat.completed}/{stat.total}
                            </span>
                            <span className="font-medium">{stat.readRate.toFixed(1)}%</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div
                              className="bg-primary h-2 rounded-full transition-all"
                              style={{ width: `${stat.readRate}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>未读人员名单</CardTitle>
                <CardDescription>
                  {selectedDoc
                    ? `${selectedDoc.title} - 版本 V${selectedDoc.version}`
                    : "请先选择一个制度"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!selectedDoc ? (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">请从左侧选择一个制度查看未读名单</p>
                  </div>
                ) : isLoadingUnread ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
                    <p className="text-muted-foreground text-sm">加载中...</p>
                  </div>
                ) : unreadUsers.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                    <p className="text-green-600 font-medium">所有人员已完成阅读确认</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {unreadUsers.map((user) => (
                      <div
                        key={user.taskId}
                        className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium">{user.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {user.departmentName || "未分配部门"} · {user.username}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">分配于</p>
                          <p className="text-sm">
                            {new Date(user.assignedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
