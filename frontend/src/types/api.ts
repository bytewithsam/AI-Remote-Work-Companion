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
  completed_projects: number;
  upcoming_meetings: number;
  pending_tasks: number;
  completed_tasks: number;
}

export interface ActivityItem {
  id: string;
  title: string;
  category: string;
  client_id: string | null;
  client_name: string | null;
  description: string | null;
  timestamp: string;
}

export interface DeadlineItem {
  id: string;
  title: string;
  item_type: "project" | "task";
  client_name: string;
  due_date: string;
  priority: "low" | "medium" | "high" | "urgent";
  route: string;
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

// --- Day 3: Clients & Projects ---

export type ClientStatus = "active" | "onboarding" | "paused" | "archived";

export interface ClientCommunicationPreferences {
  preferred_channel: "email" | "phone" | "chat" | "video";
  meeting_cadence: string;
  working_hours: string;
  language_notes: string;
}

export interface ClientRecord {
  id: string;
  user_id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  preferred_language: string;
  timezone: string;
  industry: string | null;
  communication_preferences: ClientCommunicationPreferences;
  status: ClientStatus;
  notes: string | null;
  project_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientPayload {
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  preferred_language: string;
  timezone: string;
  industry: string | null;
  communication_preferences: ClientCommunicationPreferences;
  status: ClientStatus;
  notes: string | null;
}

export interface ClientListResponse {
  items: ClientRecord[];
  total: number;
}

export interface ClientOverviewStats {
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  meetings_count: number;
  conversations_count: number;
  tasks_count: number;
  documents_count: number;
}

export interface ClientProjectSummary {
  id: string;
  title: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  progress: number;
  start_date: string | null;
  target_end_date: string | null;
  updated_at: string;
}

export interface ClientMeetingSummary {
  id: string;
  title: string;
  status: string;
  scheduled_at: string | null;
  duration_minutes: number;
}

export interface ClientConversationSummary {
  id: string;
  title: string;
  channel: string;
  updated_at: string;
}

export interface ClientTaskSummary {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_date: string | null;
}

export interface ClientDocumentSummary {
  id: string;
  title: string;
  doc_type: string;
  created_at: string;
}

export interface ClientActivityItem {
  id: string;
  client_id: string;
  project_id: string | null;
  action_type: string;
  title: string;
  description: string | null;
  created_at: string;
}

export interface ClientDetailResponse {
  client: ClientRecord;
  overview: ClientOverviewStats;
  projects: ClientProjectSummary[];
  meetings: ClientMeetingSummary[];
  conversations: ClientConversationSummary[];
  tasks: ClientTaskSummary[];
  documents: ClientDocumentSummary[];
  activities: ClientActivityItem[];
}

export type ProjectStatus = "planning" | "active" | "on_hold" | "completed";
export type ProjectPriority = "low" | "medium" | "high" | "urgent";

export interface ProjectRecord {
  id: string;
  user_id: string;
  client_id: string | null;
  client_name: string | null;
  title: string;
  description: string | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  progress: number;
  notes: string | null;
  start_date: string | null;
  target_end_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectPayload {
  title: string;
  client_id: string | null;
  description: string | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  progress: number;
  start_date: string | null;
  target_end_date: string | null;
  notes: string | null;
}

export interface ProjectListResponse {
  items: ProjectRecord[];
  total: number;
}

export interface ProjectClientSummary {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  country: string | null;
  preferred_language: string;
  status: string;
}

export interface ProjectProgressSummary {
  reported_progress: number;
  total_tasks: number;
  completed_tasks: number;
  total_requirements: number;
  approved_requirements: number;
}

export interface ProjectRequirementSummary {
  id: string;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  created_at: string;
}

export interface ProjectTaskSummary {
  id: string;
  title: string;
  priority: string;
  status: string;
  due_date: string | null;
}

export interface ProjectMeetingSummary {
  id: string;
  title: string;
  status: string;
  scheduled_at: string | null;
  duration_minutes: number;
}

export interface ProjectDocumentSummary {
  id: string;
  title: string;
  doc_type: string;
  created_at: string;
}

export interface ProjectScopeSummary {
  id: string;
  version: number;
  title: string;
  summary: string | null;
  deliverables: unknown[];
  is_active: boolean;
  created_at: string;
}

export interface ProjectScopeChangeSummary {
  id: string;
  title: string;
  description: string | null;
  impact_level: string;
  status: string;
  created_at: string;
}

export interface ProjectDetailResponse {
  project: ProjectRecord;
  client: ProjectClientSummary | null;
  progress_summary: ProjectProgressSummary;
  requirements: ProjectRequirementSummary[];
  tasks: ProjectTaskSummary[];
  meetings: ProjectMeetingSummary[];
  documents: ProjectDocumentSummary[];
  scopes: ProjectScopeSummary[];
  scope_changes: ProjectScopeChangeSummary[];
}

// --- Day 4: Central AI Chat Agent & Reply Generator ---

export type ReplyTone =
  | "Professional"
  | "Friendly"
  | "Formal"
  | "Technical"
  | "Negotiation"
  | "Follow-up"
  | "Short and direct";

export interface AgentToolInfo {
  key: string;
  name: string;
  description: string;
  status: "active" | "planned";
}

export interface AIStatusResponse {
  configured: boolean;
  provider: string;
  model: string;
  tools: AgentToolInfo[];
}

export interface ContextUsedSummary {
  user_name: string;
  client_id: string | null;
  client_name: string | null;
  project_id: string | null;
  project_title: string | null;
  missing_information: string[];
}

export interface ConversationSummary {
  id: string;
  user_id: string;
  client_id: string | null;
  client_name: string | null;
  project_id: string | null;
  project_title: string | null;
  title: string;
  channel: string;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConversationListResponse {
  items: ConversationSummary[];
  total: number;
}

export interface ChatMessageRecord {
  id: string;
  conversation_id: string;
  user_id: string;
  sender_role: "user" | "assistant" | "system" | string;
  content: string;
  model_name: string | null;
  metadata_json: {
    provider?: string;
    model?: string;
    regenerated?: boolean;
    context_used?: ContextUsedSummary;
  };
  created_at: string;
  updated_at: string;
}

export interface ConversationDetailResponse {
  conversation: ConversationSummary;
  messages: ChatMessageRecord[];
}

export interface ChatExchangeResponse {
  conversation: ConversationSummary;
  user_message: ChatMessageRecord;
  assistant_message: ChatMessageRecord;
  context_used: ContextUsedSummary;
  provider: string;
  model: string;
}

export interface ReplyGeneratorPayload {
  client_message: string;
  conversation_context: string | null;
  client_id: string | null;
  client_name: string | null;
  project_id: string | null;
  project_context: string | null;
  tone: ReplyTone;
}

export interface ReplyGeneratorResponse {
  subject_suggestion: string | null;
  reply_text: string;
  tone: ReplyTone;
  key_points: string[];
  missing_information: string[];
  context_used: ContextUsedSummary;
  never_auto_sent: boolean;
  provider: string;
  model: string;
  generated_at: string;
}
