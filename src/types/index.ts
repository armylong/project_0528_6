import { UserRole, DocStatus, PublishScope } from "@prisma/client";

export interface User {
  id: string;
  username: string;
  name: string;
  email: string | null;
  role: UserRole;
  departmentId: string | null;
  department?: Department;
}

export interface Department {
  id: string;
  name: string;
  description: string | null;
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  summary: string | null;
  status: DocStatus;
  currentVersionId: string | null;
  createdById: string;
  publishScope: PublishScope | null;
  currentVersion?: DocVersion;
  createdBy?: User;
  versions?: DocVersion[];
}

export interface DocVersion {
  id: string;
  docId: string;
  version: number;
  title: string;
  content: string;
  publishedAt: Date | null;
  publishedById: string | null;
}

export interface ReadTask {
  id: string;
  docId: string;
  versionId: string;
  userId: string;
  scope: PublishScope;
  assignedAt: Date;
  isCompleted: boolean;
  completedAt: Date | null;
  doc?: KnowledgeDoc;
  version?: DocVersion;
}

export interface ReadReceipt {
  id: string;
  userId: string;
  docId: string;
  versionId: string;
  confirmedAt: Date;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

export interface CreateDraftRequest {
  title: string;
  content: string;
  summary?: string;
}

export interface PublishDocRequest {
  docId: string;
  title?: string;
  content?: string;
  scope: PublishScope;
  departmentId?: string;
}

export interface ConfirmReadRequest {
  docId: string;
  versionId: string;
}
