export type DatabaseStatus = "connected" | "disconnected" | "not_configured";

export interface DatabaseHealth {
  provider: string;
  platform: string;
  status: DatabaseStatus;
  detail: string;
}

export interface HealthResponse {
  status: "ok" | "degraded";
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  database: DatabaseHealth;
}

export interface DashboardMetrics {
  total_clients: number;
  active_projects: number;
  upcoming_meetings: number;
  pending_tasks: number;
  completed_tasks: number;
}

export interface ActivityItem {
  id: string;
  title: string;
  category: string;
  timestamp: string;
}

export interface DeadlineItem {
  id: string;
  title: string;
  client_name: string;
  due_date: string;
  priority: "low" | "medium" | "high";
}

export interface AIModuleStatus {
  key: string;
  name: string;
  route: string;
  status: "planned" | "foundation";
  description: string;
}

export interface DashboardOverviewResponse {
  welcome_title: string;
  welcome_subtitle: string;
  metrics: DashboardMetrics;
  recent_activities: ActivityItem[];
  upcoming_deadlines: DeadlineItem[];
  ai_modules: AIModuleStatus[];
  database_status: DatabaseStatus;
  generated_at: string;
}

export interface AuthUserResponse {
  id: string;
  email: string;
  role: string;
  full_name: string;
}

export interface CommunicationPreferences {
  preferred_channel: "email" | "chat" | "video";
  email_updates: boolean;
  meeting_reminders: boolean;
  weekly_digest: boolean;
  working_hours: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  country: string | null;
  preferred_language: string;
  timezone: string;
  professional_role: string | null;
  industry: string | null;
  communication_preferences: CommunicationPreferences;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  theme: string;
  email_notifications: boolean;
  meeting_reminders: boolean;
  scope_alerts: boolean;
  default_ai_language: string;
  created_at: string;
  updated_at: string;
}

export interface ProfileWithSettingsResponse {
  profile: Profile;
  settings: UserSettings;
}

export interface ProfileUpdatePayload {
  full_name: string;
  avatar_url: string | null;
  country: string | null;
  preferred_language: string;
  timezone: string;
  professional_role: string | null;
  industry: string | null;
  communication_preferences: CommunicationPreferences;
}

export interface UserSettingsUpdatePayload {
  theme?: "light" | "dark" | "system";
  email_notifications?: boolean;
  meeting_reminders?: boolean;
  scope_alerts?: boolean;
  default_ai_language?: string;
}
