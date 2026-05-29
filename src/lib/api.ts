import { ApiResponse, LoginRequest, LoginResponse, User } from "@/types";

const API_BASE = "/api";

class ApiClient {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    localStorage.setItem("auth_token", token);
  }

  getToken(): string | null {
    if (typeof window !== "undefined") {
      return this.token || localStorage.getItem("auth_token");
    }
    return this.token;
  }

  clearToken() {
    this.token = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem("auth_token");
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
        credentials: "include",
      });

      const data = await response.json();
      return data as ApiResponse<T>;
    } catch (error) {
      console.error("API 请求错误:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "网络错误",
      };
    }
  }

  async login(data: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    return this.request<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getKnowledgeList(params?: { status?: string; scope?: string }) {
    const query = new URLSearchParams();
    if (params?.status) query.append("status", params.status);
    if (params?.scope) query.append("scope", params.scope);
    const queryString = query.toString();
    return this.request(`/knowledge${queryString ? `?${queryString}` : ""}`);
  }

  async getKnowledgeDetail(id: string) {
    return this.request(`/knowledge/${id}`);
  }

  async createDraft(data: { title: string; content: string; summary?: string }) {
    return this.request("/knowledge", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async publishDoc(
    docId: string,
    data: { title?: string; content?: string; scope: string; departmentId?: string }
  ) {
    return this.request(`/knowledge/${docId}/publish`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getMyTasks(params?: { isCompleted?: boolean }) {
    const query = new URLSearchParams();
    if (params?.isCompleted !== undefined) {
      query.append("isCompleted", params.isCompleted.toString());
    }
    const queryString = query.toString();
    return this.request(`/tasks${queryString ? `?${queryString}` : ""}`);
  }

  async confirmRead(docId: string, versionId: string) {
    return this.request("/tasks/confirm", {
      method: "POST",
      body: JSON.stringify({ docId, versionId }),
    });
  }

  async getReadRate(params?: { docId?: string; versionId?: string }) {
    const query = new URLSearchParams();
    if (params?.docId) query.append("docId", params.docId);
    if (params?.versionId) query.append("versionId", params.versionId);
    const queryString = query.toString();
    return this.request(`/stats/read-rate${queryString ? `?${queryString}` : ""}`);
  }

  async getUnreadList(docId: string, versionId: string) {
    const query = new URLSearchParams();
    query.append("docId", docId);
    query.append("versionId", versionId);
    return this.request(`/stats/unread?${query.toString()}`);
  }

  async getVersions(docId: string) {
    return this.request(`/knowledge/${docId}/versions`);
  }

  async search(query: string) {
    return this.request(`/search?q=${encodeURIComponent(query)}`);
  }

  async getAuditLogs(params?: { limit?: number; action?: string }) {
    const query = new URLSearchParams();
    if (params?.limit) query.append("limit", params.limit.toString());
    if (params?.action) query.append("action", params.action);
    const queryString = query.toString();
    return this.request(`/audit-logs${queryString ? `?${queryString}` : ""}`);
  }

  async getDepartments() {
    return this.request("/departments");
  }
}

export const apiClient = new ApiClient();
