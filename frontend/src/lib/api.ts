import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  AuthUserResponse,
  DashboardOverviewResponse,
  HealthResponse,
  ProfileUpdatePayload,
  ProfileWithSettingsResponse,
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
