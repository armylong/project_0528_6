"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api";
import { Plus, Search, FileText, Calendar, Tag } from "lucide-react";

interface KnowledgeDoc {
  id: string;
  title: string;
  summary: string | null;
  status: string;
  currentVersionId: string | null;
  createdById: string;
  publishScope: string | null;
  currentVersion?: {
    version: number;
    publishedAt: string | null;
  };
}

export default function KnowledgePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredDocs, setFilteredDocs] = useState<KnowledgeDoc[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDocs();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredDocs(docs);
    } else {
      const query = searchQuery.toLowerCase();
      setFilteredDocs(
        docs.filter(
          (doc) =>
            doc.title.toLowerCase().includes(query) ||
            (doc.summary && doc.summary.toLowerCase().includes(query))
        )
      );
    }
  }, [docs, searchQuery]);

  const fetchDocs = async () => {
    setIsLoading(true);
    try {
      const result = await apiClient.getKnowledgeList({ status: "PUBLISHED" });
      if (result.success && result.data) {
        setDocs(result.data as KnowledgeDoc[]);
      } else {
        setError(result.error || "获取文档列表失败");
      }
    } catch (err) {
      setError("获取文档列表失败，请稍后重试");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async () => {
    if (searchQuery.trim()) {
      setIsLoading(true);
      try {
        const result = await apiClient.search(searchQuery);
        if (result.success && result.data) {
          setFilteredDocs(result.data as KnowledgeDoc[]);
        }
      } catch (err) {
        console.error("搜索失败:", err);
      } finally {
        setIsLoading(false);
      }
    } else {
      setFilteredDocs(docs);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PUBLISHED":
        return (
          <span className="px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-800">
            已发布
          </span>
        );
      case "DRAFT":
        return (
          <span className="px-2 py-0.5 text-xs rounded-full bg-yellow-100 text-yellow-800">
            草稿
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-800">
            {status}
          </span>
        );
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

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">知识库</h1>
            <p className="text-muted-foreground mt-1">浏览和查看已发布的制度文档</p>
          </div>
          {user?.role === "ADMIN" && (
            <Button onClick={() => router.push("/knowledge/new")}>
              <Plus className="h-4 w-4 mr-2" />
              新建制度
            </Button>
          )}
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="flex space-x-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="搜索制度标题或内容..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="w-full pl-10 pr-4 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <Button onClick={handleSearch}>搜索</Button>
            </div>
          </CardContent>
        </Card>

        {error && (
          <div className="p-4 rounded-lg bg-destructive/10 text-destructive">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">加载中...</p>
          </div>
        ) : filteredDocs.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">暂无文档</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredDocs.map((doc) => (
              <Card
                key={doc.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => router.push(`/knowledge/${doc.id}/read`)}
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg line-clamp-2">{doc.title}</CardTitle>
                    {getStatusBadge(doc.status)}
                  </div>
                  <CardDescription className="line-clamp-2 mt-2">
                    {doc.summary || "暂无摘要"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between items-center text-sm">
                    <div className="flex items-center space-x-4">
                      {doc.currentVersion && (
                        <span className="flex items-center text-muted-foreground">
                          <FileText className="h-4 w-4 mr-1" />
                          V{doc.currentVersion.version}
                        </span>
                      )}
                      {getScopeBadge(doc.publishScope)}
                    </div>
                    {doc.currentVersion?.publishedAt && (
                      <span className="flex items-center text-muted-foreground">
                        <Calendar className="h-4 w-4 mr-1" />
                        {new Date(doc.currentVersion.publishedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
