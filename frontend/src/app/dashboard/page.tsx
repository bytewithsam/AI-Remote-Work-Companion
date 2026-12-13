"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  FolderKanban,
  ListTodo,
  Plus,
  RefreshCw,
  Sparkles,
  Users,
} from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { fetchDashboardOverview } from "@/lib/api";
import type { AIModuleStatus, DashboardOverviewResponse } from "@/types/api";

const FALLBACK_AI_MODULES: AIModuleStatus[] = [
  {
    key: "ai_chat_agent",
    name: "AI Chat Agent",
    route: "/dashboard/ai-chat",
    status: "planned",
    description: "Context-aware assistant for client, project, and workflow questions.",
  },
  {
    key: "live_ai_interpreter",
    name: "Live AI Interpreter",
    route: "/dashboard/interpreter",
    status: "planned",
    description: "Real-time multilingual translation for international client calls.",
  },
  {
    key: "ai_memory_twin",
    name: "AI Memory Twin",
    route: "/dashboard/memory-twin",
    status: "planned",
    description: "Long-term recall of client decisions, preferences, and project history.",
  },
  {
    key: "requirement_analyst",
    name: "Requirement Analyst",
    route: "/dashboard/requirement-analyst",
    status: "planned",
    description: "Structures raw client briefs and notes into clear specifications.",
  },
  {
    key: "scope_guardian",
    name: "Scope Guardian",
    route: "/dashboard/scope-guardian",
    status: "planned",
    description: "Flags scope changes and out-of-contract requests early.",
  },
];

const QUICK_ACTIONS = [
  {
    title: "Manage Profile",
    description: "Complete your role, timezone & communication settings",
    href: "/dashboard/settings",
    icon: Users,
  },
  {
    title: "Schedule Meeting",
    description: "Prepare cross-border call agenda",
    href: "/dashboard/meetings",
    icon: CalendarClock,
  },
  {
    title: "Create Task",
    description: "Track project deliverables and due dates",
    href: "/dashboard/tasks",
    icon: ListTodo,
  },
  {
    title: "Upload Document",
    description: "Organize briefs, SOWs, and specs",
    href: "/dashboard/documents",
    icon: FileText,
  },
];

export default function DashboardOverviewPage() {
  const { session, user } = useAuth();
  const [overview, setOverview] = useState<DashboardOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    if (!session?.access_token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setApiError(null);
    try {
      const data = await fetchDashboardOverview(session.access_token);
      setOverview(data);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Unable to reach the FastAPI backend."
      );
    } finally {
      setLoading(false);
    }
  }, [session?.access_token]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const metrics = overview?.metrics ?? {
    total_clients: 0,
    active_projects: 0,
    upcoming_meetings: 0,
    pending_tasks: 0,
    completed_tasks: 0,
  };
  const aiModules = overview?.ai_modules ?? FALLBACK_AI_MODULES;
  const recentActivities = overview?.recent_activities ?? [];
  const upcomingDeadlines = overview?.upcoming_deadlines ?? [];
  const fallbackName = String(user?.user_metadata?.full_name ?? "").trim();

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-up">
      {/* Welcome Message */}
      <Card className="border-indigo-100 bg-gradient-to-r from-white via-white to-indigo-50/60">
        <CardContent className="flex flex-col justify-between gap-4 p-6 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">Authenticated Workspace</Badge>
              {overview ? (
                <Badge
                  variant={
                    overview.database_status === "connected"
                      ? "success"
                      : "neutral"
                  }
                >
                  Backend Synced • DB:{" "}
                  {overview.database_status.replace("_", " ")}
                </Badge>
              ) : null}
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {overview?.welcome_title ??
                (fallbackName
                  ? `Welcome back, ${fallbackName}`
                  : "Welcome to AI Remote Work Companion")}
            </h2>
            <p className="max-w-2xl text-sm text-slate-600">
              {overview?.welcome_subtitle ??
                "Your authenticated workspace is protected with Supabase Auth and user-isolated PostgreSQL data."}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadOverview()}
              disabled={loading}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh API
            </Button>
            <Button asChild size="sm">
              <Link href="/dashboard/settings">
                <Plus className="h-3.5 w-3.5" />
                Edit Profile
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {apiError && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">
                Backend sync notice
              </p>
              <p className="text-amber-800">
                Showing initial empty-state layout ({apiError}). Ensure FastAPI
                and PostgreSQL are configured and running.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadOverview()}
            className="shrink-0 border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
          >
            Retry Connection
          </Button>
        </div>
      )}

      {/* 5 Core Overview Metrics */}
      <section aria-label="Workspace metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            title="Total Clients"
            value={metrics.total_clients}
            helperText="No clients added yet"
            icon={Users}
            accentClassName="bg-indigo-50 text-indigo-600"
          />
          <StatCard
            title="Active Projects"
            value={metrics.active_projects}
            helperText="Projects appear after onboarding"
            icon={FolderKanban}
            accentClassName="bg-violet-50 text-violet-600"
          />
          <StatCard
            title="Upcoming Meetings"
            value={metrics.upcoming_meetings}
            helperText="No calls scheduled"
            icon={CalendarClock}
            accentClassName="bg-sky-50 text-sky-600"
          />
          <StatCard
            title="Pending Tasks"
            value={metrics.pending_tasks}
            helperText="Zero open deliverables"
            icon={Clock}
            accentClassName="bg-amber-50 text-amber-600"
          />
          <StatCard
            title="Completed Tasks"
            value={metrics.completed_tasks}
            helperText="Completed work tracks here"
            icon={CheckCircle2}
            accentClassName="bg-emerald-50 text-emerald-600"
          />
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Recent Activities</CardTitle>
                <CardDescription>
                  Client updates, meeting logs, and project milestones appear
                  here.
                </CardDescription>
              </div>
              <Badge variant="neutral">Live Feed Empty</Badge>
            </CardHeader>
            <CardContent>
              {recentActivities.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title="No workspace activity yet"
                  description="Once you begin adding clients, scheduling calls, and updating tasks, chronological workspace events will be recorded here."
                  actionLabel="Open Clients"
                  actionHref="/dashboard/clients"
                  secondaryLabel="View Notifications"
                  secondaryHref="/dashboard/notifications"
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {recentActivities.map((item) => (
                    <li key={item.id} className="py-3 text-sm">
                      {item.title}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Upcoming Deadlines</CardTitle>
                <CardDescription>
                  Keep international client deliverables and review dates on
                  schedule.
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/tasks">
                  View Tasks
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {upcomingDeadlines.length === 0 ? (
                <EmptyState
                  icon={ListTodo}
                  title="No upcoming deadlines"
                  description="Your schedule is clear. Task due dates and contract milestones will appear in this table once task tracking is populated."
                  actionLabel="Go to Tasks"
                  actionHref="/dashboard/tasks"
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                        <th className="py-2">Deliverable</th>
                        <th className="py-2">Client</th>
                        <th className="py-2">Due Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcomingDeadlines.map((deadline) => (
                        <tr key={deadline.id} className="border-b border-slate-100">
                          <td className="py-2.5 font-medium">{deadline.title}</td>
                          <td className="py-2.5 text-slate-600">
                            {deadline.client_name}
                          </td>
                          <td className="py-2.5 text-slate-500">
                            {deadline.due_date}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Jump directly to core workspace modules.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.title}
                    href={action.href}
                    className="group flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 transition-all hover:border-indigo-200 hover:bg-indigo-50/40"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/80">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900">
                        {action.title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {action.description}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          <Card className="border-indigo-200/80 bg-gradient-to-b from-indigo-50/50 to-white">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <CardTitle>AI Assistant Shortcut</CardTitle>
                </div>
                <Badge variant="default">Planned</Badge>
              </div>
              <CardDescription>
                Preview the five AI modules scheduled for upcoming implementation
                phases.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                {aiModules.map((module) => (
                  <Link
                    key={module.key}
                    href={module.route}
                    className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs transition-colors hover:border-indigo-200 hover:bg-slate-50"
                  >
                    <span className="font-medium text-slate-800">
                      {module.name}
                    </span>
                    <Badge variant="neutral" className="text-[10px]">
                      {module.status}
                    </Badge>
                  </Link>
                ))}
              </div>
              <Button asChild className="w-full" size="sm">
                <Link href="/dashboard/ai-chat">
                  <Bot className="h-4 w-4" />
                  Open AI Chat Agent Layout
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
