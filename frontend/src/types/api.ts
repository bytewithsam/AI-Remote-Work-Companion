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
