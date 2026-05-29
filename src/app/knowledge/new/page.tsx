"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api";
import { ArrowLeft, Save, Send } from "lucide-react";

interface Department {
  id: string;
  name: string;
  description: string;
}

export default function NewKnowledgePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [scope, setScope] = useState<"ALL" | "DEPARTMENT">("ALL");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDepartments = async () => {
      setIsLoadingDepartments(true);
      try {
        const result = await apiClient.getDepartments();
        if (result.success && result.data) {
          setDepartments(result.data as Department[]);
          if ((result.data as Department[]).length > 0) {
            setDepartmentId((result.data as Department[])[0].id);
          }
        }
      } catch (err) {
        console.error("获取部门列表失败:", err);
      } finally {
        setIsLoadingDepartments(false);
      }
    };

    if (user?.role === "ADMIN") {
      fetchDepartments();
    }
  }, [user]);

  if (user?.role !== "ADMIN") {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">您没有权限访问此页面</p>
          <Button className="mt-4" onClick={() => router.push("/knowledge")}>
            返回知识库
          </Button>
        </div>
      </Layout>
    );
  }

  const handleSaveDraft = async () => {
    if (!title.trim() || !content.trim()) {
      setError("标题和内容不能为空");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const result = await apiClient.createDraft({
        title: title.trim(),
        summary: summary.trim() || undefined,
        content: content.trim(),
      });

      if (result.success) {
        router.push("/knowledge");
      } else {
        setError(result.error || "保存失败");
      }
    } catch (err) {
      setError("保存失败，请稍后重试");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!title.trim() || !content.trim()) {
      setError("标题和内容不能为空");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const draftResult = await apiClient.createDraft({
        title: title.trim(),
        summary: summary.trim() || undefined,
        content: content.trim(),
      });

      if (!draftResult.success || !draftResult.data) {
        setError(draftResult.error || "创建草稿失败");
        return;
      }

      const docId = (draftResult.data as { id: string }).id;

      const publishResult = await apiClient.publishDoc(docId, {
        scope,
        departmentId: scope === "DEPARTMENT" ? departmentId : undefined,
      });

      if (publishResult.success) {
        router.push("/knowledge");
      } else {
        setError(publishResult.error || "发布失败");
      }
    } catch (err) {
      setError("发布失败，请稍后重试");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/knowledge")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回
          </Button>
          <div>
            <h1 className="text-2xl font-bold">新建制度</h1>
            <p className="text-muted-foreground mt-1">创建并发布新的制度文档</p>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-destructive/10 text-destructive">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>基本信息</CardTitle>
                <CardDescription>填写制度的基本信息和内容</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">标题 *</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="请输入制度标题"
                    className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">摘要</label>
                  <textarea
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="请输入制度摘要（可选）"
                    rows={2}
                    className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">内容 *</label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="请输入制度内容（支持简单 Markdown 格式）"
                    rows={20}
                    className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring font-mono text-sm"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>发布设置</CardTitle>
                <CardDescription>配置发布范围和选项</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">发布范围</label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2">
                      <input
                        type="radio"
                        name="scope"
                        value="ALL"
                        checked={scope === "ALL"}
                        onChange={() => setScope("ALL")}
                        className="h-4 w-4 text-primary"
                      />
                      <span className="text-sm">全公司</span>
                    </label>
                    <label className="flex items-center space-x-2">
                      <input
                        type="radio"
                        name="scope"
                        value="DEPARTMENT"
                        checked={scope === "DEPARTMENT"}
                        onChange={() => setScope("DEPARTMENT")}
                        className="h-4 w-4 text-primary"
                      />
                      <span className="text-sm">指定部门</span>
                    </label>
                  </div>
                </div>

                {scope === "DEPARTMENT" && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">选择部门</label>
                    {isLoadingDepartments ? (
                      <div className="text-sm text-muted-foreground">加载中...</div>
                    ) : departments.length > 0 ? (
                      <select
                        value={departmentId}
                        onChange={(e) => setDepartmentId(e.target.value)}
                        className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="text-sm text-muted-foreground">暂无可用部门</div>
                    )}
                  </div>
                )}
              </CardContent>
              <CardFooter className="flex flex-col space-y-2">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleSaveDraft}
                  disabled={isLoading}
                >
                  <Save className="h-4 w-4 mr-2" />
                  保存草稿
                </Button>
                <Button
                  className="w-full"
                  onClick={handlePublish}
                  disabled={isLoading}
                >
                  <Send className="h-4 w-4 mr-2" />
                  {isLoading ? "发布中..." : "立即发布"}
                </Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Markdown 提示</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p><code className="bg-muted px-1 rounded"># 标题</code> 一级标题</p>
                <p><code className="bg-muted px-1 rounded">## 标题</code> 二级标题</p>
                <p><code className="bg-muted px-1 rounded">**粗体**</code> 粗体</p>
                <p><code className="bg-muted px-1 rounded">- 列表项</code> 无序列表</p>
                <p><code className="bg-muted px-1 rounded">1. 列表项</code> 有序列表</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
