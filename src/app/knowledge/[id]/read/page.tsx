"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api";
import { ArrowLeft, CheckCircle, FileText, Calendar, Tag } from "lucide-react";

interface DocDetail {
  id: string;
  title: string;
  summary: string | null;
  status: string;
  currentVersionId: string | null;
  createdById: string;
  publishScope: string | null;
  currentVersion?: {
    id: string;
    version: number;
    title: string;
    content: string;
    publishedAt: string | null;
    publishedById: string | null;
  };
  versions?: Array<{
    id: string;
    version: number;
    title: string;
    content: string;
    publishedAt: string | null;
  }>;
}

function renderMarkdown(content: string): string {
  let html = content
    .replace(/^### (.*$)/gim, "<h3>$1</h3>")
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/^# (.*$)/gim, "<h1>$1</h1>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/^- (.*$)/gim, "<li>$1</li>")
    .replace(/^\d+\. (.*$)/gim, "<li>$1</li>");

  const lines = html.split("\n");
  let inList = false;
  const result: string[] = [];

  for (const line of lines) {
    if (line.startsWith("<li>")) {
      if (!inList) {
        result.push("<ul>");
        inList = true;
      }
      result.push(line);
    } else {
      if (inList) {
        result.push("</ul>");
        inList = false;
      }
      if (line.trim()) {
        result.push(`<p>${line}</p>`);
      }
    }
  }

  if (inList) {
    result.push("</ul>");
  }

  return result.join("");
}

export default function ReadKnowledgePage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const docId = params?.id as string;

  const [doc, setDoc] = useState<DocDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isConfirming, setIsConfirming] = useState(false);
  const [hasConfirmed, setHasConfirmed] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null);

  useEffect(() => {
    if (docId) {
      fetchDoc();
      checkConfirmation();
    }
  }, [docId]);

  const fetchDoc = async () => {
    setIsLoading(true);
    try {
      const result = await apiClient.getKnowledgeDetail(docId);
      if (result.success && result.data) {
        setDoc(result.data as DocDetail);
      } else {
        setError(result.error || "获取文档失败");
      }
    } catch (err) {
      setError("获取文档失败，请稍后重试");
    } finally {
      setIsLoading(false);
    }
  };

  const checkConfirmation = async () => {
    try {
      const tasksResult = await apiClient.getMyTasks();
      if (tasksResult.success && tasksResult.data) {
        const tasks = tasksResult.data as Array<{
          docId: string;
          versionId: string;
          isCompleted: boolean;
        }>;
        const task = tasks.find((t) => t.docId === docId && t.isCompleted);
        setHasConfirmed(!!task);
      }
    } catch (err) {
      console.error("检查确认状态失败:", err);
    }
  };

  const handleConfirm = async () => {
    if (!doc?.currentVersion) return;

    setIsConfirming(true);
    try {
      const result = await apiClient.confirmRead(docId, doc.currentVersion.id);
      if (result.success) {
        setHasConfirmed(true);
      } else {
        setError(result.error || "确认失败");
      }
    } catch (err) {
      setError("确认失败，请稍后重试");
    } finally {
      setIsConfirming(false);
    }
  };

  const getScopeBadge = (scope: string | null) => {
    switch (scope) {
      case "ALL":
        return (
          <span className="flex items-center text-xs text-muted-foreground">
            <Tag className="h-3 w-3 mr-1" />
            全公司
          </span>
        );
      case "DEPARTMENT":
        return (
          <span className="flex items-center text-xs text-muted-foreground">
            <Tag className="h-3 w-3 mr-1" />
            部门
          </span>
        );
      default:
        return null;
    }
  };

  const displayContent = selectedVersion
    ? doc?.versions?.find((v) => v.version === selectedVersion)?.content
    : doc?.currentVersion?.content;

  if (isLoading) {
    return (
      <Layout>
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </Layout>
    );
  }

  if (error || !doc) {
    return (
      <Layout>
        <div className="space-y-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/knowledge")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回
          </Button>
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-destructive">{error || "文档不存在"}</p>
              <Button className="mt-4" onClick={() => router.push("/knowledge")}>
                返回知识库
              </Button>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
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
              <h1 className="text-2xl font-bold">{doc.title}</h1>
              <div className="flex items-center space-x-4 mt-1">
                <span className="flex items-center text-muted-foreground text-sm">
                  <FileText className="h-4 w-4 mr-1" />
                  版本 V{doc.currentVersion?.version || 1}
                </span>
                {doc.currentVersion?.publishedAt && (
                  <span className="flex items-center text-muted-foreground text-sm">
                    <Calendar className="h-4 w-4 mr-1" />
                    {new Date(doc.currentVersion.publishedAt).toLocaleDateString()}
                  </span>
                )}
                {getScopeBadge(doc.publishScope)}
              </div>
            </div>
          </div>

          {user?.role !== "ADMIN" && (
            <div>
              {hasConfirmed ? (
                <Button variant="outline" disabled>
                  <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                  已确认阅读
                </Button>
              ) : (
                <Button onClick={handleConfirm} disabled={isConfirming}>
                  {isConfirming ? "确认中..." : "确认已阅读"}
                </Button>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-destructive/10 text-destructive">
            {error}
          </div>
        )}

        {doc.versions && doc.versions.length > 1 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">历史版本</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {doc.versions.map((version) => (
                  <Button
                    key={version.id}
                    variant={
                      selectedVersion === version.version ||
                      (!selectedVersion && version.version === doc.currentVersion?.version)
                        ? "default"
                        : "outline"
                    }
                    size="sm"
                    onClick={() =>
                      setSelectedVersion(
                        version.version === doc.currentVersion?.version ? null : version.version
                      )
                    }
                  >
                    V{version.version}
                    {version.publishedAt && (
                      <span className="ml-2 text-xs opacity-70">
                        {new Date(version.publishedAt).toLocaleDateString()}
                      </span>
                    )}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="pt-6">
            <div
              className="prose max-w-none"
              dangerouslySetInnerHTML={{ __html: displayContent ? renderMarkdown(displayContent) : "" }}
            />
          </CardContent>
        </Card>

        {user?.role !== "ADMIN" && (
          <div className="flex justify-end">
            {hasConfirmed ? (
              <Button variant="outline" disabled>
                <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                已确认阅读
              </Button>
            ) : (
              <Button onClick={handleConfirm} disabled={isConfirming}>
                {isConfirming ? "确认中..." : "确认已阅读"}
              </Button>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
