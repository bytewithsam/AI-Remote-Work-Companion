import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  AIStatusResponse,
  AuthUserResponse,
  ChatExchangeResponse,
  ClientActivityItem,
  ClientDetailResponse,
  ClientListResponse,
  ClientPayload,
  ClientRecord,
  ConversationDetailResponse,
  ConversationListResponse,
  ConversationSummary,
  DashboardOverviewResponse,
  HealthResponse,
  ProfileUpdatePayload,
  ProfileWithSettingsResponse,
  ProjectDetailResponse,
  ProjectListResponse,
  ProjectPayload,
  ProjectRecord,
  ReplyGeneratorPayload,
  ReplyGeneratorResponse,
  UserSettings,
  UserSettingsUpdatePayload,
} from "@/types/api";

const DEFAULT_API_BASE = "http://localhost:8000";

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_BASE).replace(/\/$/, "");
}

export class ApiClientError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
  }
}

async function resolveBrowserAccessToken(explicitToken?: string): Promise<string | null> {
  if (explicitToken) {
    return explicitToken;
  }
  if (typeof window === "undefined") {
    return null;
  }
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return null;
  }
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

async function requestJson<T>(
  path: string,
  init?: RequestInit,
  options?: { requireAuth?: boolean; accessToken?: string }
): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");

  if (options?.requireAuth) {
    const token = await resolveBrowserAccessToken(options.accessToken);
    if (!token) {
      throw new ApiClientError("Authentication session is missing. Please sign in.", 401);
    }
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    try {
      const data = await response.json();
      if (data?.error?.message) {
        errorMessage = data.error.message;
      } else if (data?.detail) {
        errorMessage = String(data.detail);
      }
    } catch {
      // Ignore JSON parsing failure for non-JSON error bodies
    }
    throw new ApiClientError(errorMessage, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function fetchHealthStatus(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/v1/health");
}

export async function fetchAuthenticatedUser(
  accessToken?: string
): Promise<AuthUserResponse> {
  return requestJson<AuthUserResponse>("/api/v1/auth/me", undefined, {
    requireAuth: true,
    accessToken,
  });
}

export async function fetchDashboardOverview(
  accessToken?: string
): Promise<DashboardOverviewResponse> {
  return requestJson<DashboardOverviewResponse>(
    "/api/v1/dashboard/overview",
    undefined,
    {
      requireAuth: true,
      accessToken,
    }
  );
}

export async function fetchMyProfile(
  accessToken?: string
): Promise<ProfileWithSettingsResponse> {
  return requestJson<ProfileWithSettingsResponse>(
    "/api/v1/profiles/me",
    undefined,
    {
      requireAuth: true,
      accessToken,
    }
  );
}

export async function updateMyProfile(
  payload: ProfileUpdatePayload,
  accessToken?: string
): Promise<ProfileWithSettingsResponse> {
  return requestJson<ProfileWithSettingsResponse>(
    "/api/v1/profiles/me",
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
    {
      requireAuth: true,
      accessToken,
    }
  );
}

export async function updateMySettings(
  payload: UserSettingsUpdatePayload,
  accessToken?: string
): Promise<UserSettings> {
  return requestJson<UserSettings>(
    "/api/v1/profiles/me/settings",
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
    {
      requireAuth: true,
      accessToken,
    }
  );
}

// --- Day 3: Clients API ---

export interface ClientFilters {
  search?: string;
  status?: string;
  country?: string;
  industry?: string;
}

export async function fetchClients(
  filters?: ClientFilters,
  accessToken?: string
): Promise<ClientListResponse> {
  const params = new URLSearchParams();
  if (filters?.search) params.set("search", filters.search);
  if (filters?.status && filters.status !== "all") params.set("status", filters.status);
  if (filters?.country && filters.country !== "all") params.set("country", filters.country);
  if (filters?.industry && filters.industry !== "all") params.set("industry", filters.industry);

  const qs = params.toString();
  return requestJson<ClientListResponse>(
    `/api/v1/clients${qs ? `?${qs}` : ""}`,
    undefined,
    { requireAuth: true, accessToken }
  );
}

export async function fetchClientDetail(
  clientId: string,
  accessToken?: string
): Promise<ClientDetailResponse> {
  return requestJson<ClientDetailResponse>(
    `/api/v1/clients/${clientId}`,
    undefined,
    { requireAuth: true, accessToken }
  );
}

export async function createClient(
  payload: ClientPayload,
  accessToken?: string
): Promise<ClientRecord> {
  return requestJson<ClientRecord>(
    "/api/v1/clients",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    { requireAuth: true, accessToken }
  );
}

export async function updateClient(
  clientId: string,
  payload: ClientPayload,
  accessToken?: string
): Promise<ClientRecord> {
  return requestJson<ClientRecord>(
    `/api/v1/clients/${clientId}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
    { requireAuth: true, accessToken }
  );
}

export async function addClientNote(
  clientId: string,
  note: string,
  updateClientNotes = true,
  accessToken?: string
): Promise<ClientActivityItem> {
  return requestJson<ClientActivityItem>(
    `/api/v1/clients/${clientId}/notes`,
    {
      method: "POST",
      body: JSON.stringify({ note, update_client_notes: updateClientNotes }),
    },
    { requireAuth: true, accessToken }
  );
}

export async function deleteClient(
  clientId: string,
  accessToken?: string
): Promise<void> {
  return requestJson<void>(
    `/api/v1/clients/${clientId}`,
    { method: "DELETE" },
    { requireAuth: true, accessToken }
  );
}

// --- Day 3: Projects API ---

export interface ProjectFilters {
  search?: string;
  status?: string;
  priority?: string;
  clientId?: string;
}

export async function fetchProjects(
  filters?: ProjectFilters,
  accessToken?: string
): Promise<ProjectListResponse> {
  const params = new URLSearchParams();
  if (filters?.search) params.set("search", filters.search);
  if (filters?.status && filters.status !== "all") params.set("status", filters.status);
  if (filters?.priority && filters.priority !== "all") params.set("priority", filters.priority);
  if (filters?.clientId && filters.clientId !== "all") params.set("client_id", filters.clientId);

  const qs = params.toString();
  return requestJson<ProjectListResponse>(
    `/api/v1/projects${qs ? `?${qs}` : ""}`,
    undefined,
    { requireAuth: true, accessToken }
  );
}

export async function fetchProjectDetail(
  projectId: string,
  accessToken?: string
): Promise<ProjectDetailResponse> {
  return requestJson<ProjectDetailResponse>(
    `/api/v1/projects/${projectId}`,
    undefined,
    { requireAuth: true, accessToken }
  );
}

export async function createProject(
  payload: ProjectPayload,
  accessToken?: string
): Promise<ProjectRecord> {
  return requestJson<ProjectRecord>(
    "/api/v1/projects",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    { requireAuth: true, accessToken }
  );
}

export async function updateProject(
  projectId: string,
  payload: ProjectPayload,
  accessToken?: string
): Promise<ProjectRecord> {
  return requestJson<ProjectRecord>(
    `/api/v1/projects/${projectId}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
    { requireAuth: true, accessToken }
  );
}

export async function deleteProject(
  projectId: string,
  accessToken?: string
): Promise<void> {
  return requestJson<void>(
    `/api/v1/projects/${projectId}`,
    { method: "DELETE" },
    { requireAuth: true, accessToken }
  );
}

// --- Day 4: Central AI Chat Agent & Reply Generator ---

export async function fetchAiStatus(
  accessToken?: string
): Promise<AIStatusResponse> {
  return requestJson<AIStatusResponse>("/api/v1/ai/status", undefined, {
    requireAuth: true,
    accessToken,
  });
}

export async function fetchConversations(
  accessToken?: string
): Promise<ConversationListResponse> {
  return requestJson<ConversationListResponse>(
    "/api/v1/ai/conversations",
    undefined,
    { requireAuth: true, accessToken }
  );
}

export async function createConversation(
  payload: {
    title?: string;
    client_id?: string | null;
    project_id?: string | null;
  },
  accessToken?: string
): Promise<ConversationSummary> {
  return requestJson<ConversationSummary>(
    "/api/v1/ai/conversations",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    { requireAuth: true, accessToken }
  );
}

export async function fetchConversationDetail(
  conversationId: string,
  accessToken?: string
): Promise<ConversationDetailResponse> {
  return requestJson<ConversationDetailResponse>(
    `/api/v1/ai/conversations/${conversationId}`,
    undefined,
    { requireAuth: true, accessToken }
  );
}

export async function sendChatMessage(
  conversationId: string,
  payload: {
    content: string;
    client_id?: string | null;
    project_id?: string | null;
  },
  accessToken?: string
): Promise<ChatExchangeResponse> {
  return requestJson<ChatExchangeResponse>(
    `/api/v1/ai/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    { requireAuth: true, accessToken }
  );
}

export async function regenerateChatResponse(
  conversationId: string,
  accessToken?: string
): Promise<ChatExchangeResponse> {
  return requestJson<ChatExchangeResponse>(
    `/api/v1/ai/conversations/${conversationId}/regenerate`,
    { method: "POST" },
    { requireAuth: true, accessToken }
  );
}

export async function clearConversationMessages(
  conversationId: string,
  accessToken?: string
): Promise<ConversationSummary> {
  return requestJson<ConversationSummary>(
    `/api/v1/ai/conversations/${conversationId}/messages`,
    { method: "DELETE" },
    { requireAuth: true, accessToken }
  );
}

export async function deleteConversation(
  conversationId: string,
  accessToken?: string
): Promise<void> {
  return requestJson<void>(
    `/api/v1/ai/conversations/${conversationId}`,
    { method: "DELETE" },
    { requireAuth: true, accessToken }
  );
}

export async function generateClientReply(
  payload: ReplyGeneratorPayload,
  accessToken?: string
): Promise<ReplyGeneratorResponse> {
  return requestJson<ReplyGeneratorResponse>(
    "/api/v1/ai/reply",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    { requireAuth: true, accessToken }
  );
}
