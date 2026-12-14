"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckSquare,
  FileSearch,
  FileText,
  Loader2,
  Pencil,
  ShieldAlert,
  Trash2,
} from "lucide-react";

import { ProjectFormModal } from "@/components/crm/project-form-modal";
import {
  formatDateShort,
  ProjectPriorityBadge,
  ProjectStatusBadge,
} from "@/components/crm/status-badges";
import { useAuth } from "@/components/providers/auth-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  deleteProject,
  fetchClients,
  fetchProjectDetail,
  updateProject,
} from "@/lib/api";
import type {
  ClientRecord,
  ProjectDetailResponse,
  ProjectPayload,
} from "@/types/api";

export default function ProjectDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const projectId = params?.id ?? "";

  const [detail, setDetail] = useState<ProjectDetailResponse | null>(null);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!session?.access_token || !projectId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [projDetail, clientList] = await Promise.all([
        fetchProjectDetail(projectId, session.access_token),
        fetchClients(undefined, session.access_token),
      ]);
      setDetail(projDetail);
      setClients(clientList.items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load project workspace."
      );
    } finally {
      setLoading(false);
    }
  }, [session?.access_token, projectId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleUpdate = async (payload: ProjectPayload) => {
    if (!session?.access_token || !detail) return;
    await updateProject(detail.project.id, payload, session.access_token);
    await loadDetail();
  };

  const handleDelete = async () => {
    if (!session?.access_token || !detail) return;
    if (!window.confirm(`Delete project "${detail.project.title}"?`)) return;
    setDeleting(true);
    try {
      await deleteProject(detail.project.id, session.access_token);
      router.push("/dashboard/projects");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete project."
      );
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
        Loading project workspace...
      </div>
    );
  }

  if (error && !detail) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/projects">
            <ArrowLeft className="h-4 w-4" />
            Back to Projects
          </Link>
        </Button>
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!detail) return null;

  const { project, client, progress_summary: progressSummary } = detail;

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:flex-row lg:items-center">
        <div className="space-y-2">
          <Link
            href="/dashboard/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Projects Directory
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {project.title}
            </h2>
            <ProjectStatusBadge status={project.status} />
            <ProjectPriorityBadge priority={project.priority} />
          </div>
          <p className="text-sm text-slate-500">
            Start: {formatDateShort(project.start_date)} • Deadline:{" "}
            {formatDateShort(project.target_end_date)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditModalOpen(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Project
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleDelete()}
            disabled={deleting}
            className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Top Summary Strip: Status, Deadline, Progress, Associated Client */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Project Status
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <ProjectStatusBadge status={project.status} />
              <ProjectPriorityBadge priority={project.priority} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Deadline
            </p>
            <p className="mt-2 font-display text-lg font-bold text-slate-900">
              {formatDateShort(project.target_end_date)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Started {formatDateShort(project.start_date)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Progress
              </p>
              <span className="font-mono text-sm font-bold text-indigo-600">
                {progressSummary.reported_progress}%
              </span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${progressSummary.reported_progress}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {progressSummary.completed_tasks}/{progressSummary.total_tasks} tasks
              completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Associated Client
            </p>
            {client ? (
              <div className="mt-2">
                <Link
                  href={`/dashboard/clients/${client.id}`}
                  className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <Building2 className="h-4 w-4" />
                  {client.name}
                </Link>
                <p className="mt-0.5 text-xs text-slate-500">
                  {client.company || client.country || client.status}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-400">
                No client assigned yet
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Overview & Notes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Project Overview</CardTitle>
            <CardDescription>
              Scope summary, delivery goals, and description.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {project.description || "No project description provided yet."}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Project Notes</CardTitle>
            <CardDescription>
              Internal notes, reminders, and milestones.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {project.notes || "No project notes recorded yet."}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Requirements & Tasks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Requirements</CardTitle>
              <CardDescription>
                Structured requirements linked to this project.
              </CardDescription>
            </div>
            <Badge variant="neutral">{detail.requirements.length}</Badge>
          </CardHeader>
          <CardContent>
            {detail.requirements.length === 0 ? (
              <EmptyState
                icon={FileSearch}
                title="No requirements recorded yet"
                description="Saved project requirements from PostgreSQL will appear here."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {detail.requirements.map((req) => (
                  <li key={req.id} className="flex items-center justify-between py-3 text-sm">
                    <span className="font-medium text-slate-900">{req.title}</span>
                    <Badge variant="neutral">{req.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Tasks</CardTitle>
              <CardDescription>
                Deliverables and action items tracked for this project.
              </CardDescription>
            </div>
            <Badge variant="neutral">{detail.tasks.length}</Badge>
          </CardHeader>
          <CardContent>
            {detail.tasks.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                title="No tasks assigned to this project"
                description="Tasks linked to this project in PostgreSQL will appear here."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {detail.tasks.map((task) => (
                  <li key={task.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-slate-900">{task.title}</p>
                      <p className="text-xs text-slate-500">
                        Due: {formatDateShort(task.due_date)}
                      </p>
                    </div>
                    <Badge variant="neutral">{task.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Meetings, Documents, and Scope Information */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Meeting History</CardTitle>
              <CardDescription>Calls linked to this project.</CardDescription>
            </div>
            <Badge variant="neutral">{detail.meetings.length}</Badge>
          </CardHeader>
          <CardContent>
            {detail.meetings.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="No meetings yet"
                description="Saved project meetings will appear here."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {detail.meetings.map((m) => (
                  <li key={m.id} className="py-2.5 text-sm">
                    <p className="font-medium text-slate-900">{m.title}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateShort(m.scheduled_at)} • {m.status}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Documents</CardTitle>
              <CardDescription>Files attached to this project.</CardDescription>
            </div>
            <Badge variant="neutral">{detail.documents.length}</Badge>
          </CardHeader>
          <CardContent>
            {detail.documents.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No documents yet"
                description="Saved project documents will appear here."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {detail.documents.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="font-medium text-slate-900">{doc.title}</span>
                    <Badge variant="neutral">{doc.doc_type}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Scope Information</CardTitle>
              <CardDescription>
                Baselines ({detail.scopes.length}) & changes (
                {detail.scope_changes.length})
              </CardDescription>
            </div>
            <Badge variant="neutral">{detail.scopes.length}</Badge>
          </CardHeader>
          <CardContent>
            {detail.scopes.length === 0 && detail.scope_changes.length === 0 ? (
              <EmptyState
                icon={ShieldAlert}
                title="No scope baselines yet"
                description="Project scopes and change alerts saved in PostgreSQL will appear here."
              />
            ) : (
              <div className="space-y-3 text-sm">
                {detail.scopes.map((scope) => (
                  <div
                    key={scope.id}
                    className="rounded-lg border border-slate-200 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        v{scope.version}: {scope.title}
                      </span>
                      {scope.is_active && <Badge variant="success">Active</Badge>}
                    </div>
                    {scope.summary && (
                      <p className="mt-1 text-xs text-slate-600">{scope.summary}</p>
                    )}
                  </div>
                ))}
                {detail.scope_changes.map((sc) => (
                  <div
                    key={sc.id}
                    className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs"
                  >
                    <p className="font-semibold text-amber-900">{sc.title}</p>
                    <p className="text-amber-800">
                      Impact: {sc.impact_level} • Status: {sc.status}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ProjectFormModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSubmit={handleUpdate}
        clients={clients}
        initialProject={project}
      />
    </div>
  );
}
