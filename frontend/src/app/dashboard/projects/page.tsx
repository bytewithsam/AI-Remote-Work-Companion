"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Compass,
  ExternalLink,
  FolderKanban,
  Loader2,
  Pencil,
  Plus,
  Search,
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
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  createProject,
  deleteProject,
  fetchClients,
  fetchProjects,
  updateProject,
} from "@/lib/api";
import type { ClientRecord, ProjectPayload, ProjectRecord } from "@/types/api";

export default function ProjectsPage() {
  const { session } = useAuth();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [clientFilter, setClientFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!session?.access_token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [projRes, clientRes] = await Promise.all([
        fetchProjects(
          {
            search: search.trim() || undefined,
            status: statusFilter,
            priority: priorityFilter,
            clientId: clientFilter,
          },
          session.access_token
        ),
        fetchClients(undefined, session.access_token),
      ]);
      setProjects(projRes.items);
      setClients(clientRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load projects.");
    } finally {
      setLoading(false);
    }
  }, [
    session?.access_token,
    search,
    statusFilter,
    priorityFilter,
    clientFilter,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadData]);

  const counts = useMemo(() => {
    return {
      planning: projects.filter((p) => p.status === "planning").length,
      active: projects.filter((p) => p.status === "active").length,
      completed: projects.filter((p) => p.status === "completed").length,
    };
  }, [projects]);

  const handleSaveProject = async (payload: ProjectPayload) => {
    if (!session?.access_token) return;
    if (editingProject) {
      await updateProject(editingProject.id, payload, session.access_token);
    } else {
      await createProject(payload, session.access_token);
    }
    await loadData();
  };

  const handleDeleteProject = async (project: ProjectRecord) => {
    if (!session?.access_token) return;
    if (!window.confirm(`Delete project "${project.title}"?`)) return;
    setDeletingId(project.id);
    setError(null);
    try {
      await deleteProject(project.id, session.access_token);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete project."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
            Project Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create projects, assign them to clients, and track deadlines,
            statuses, priorities, and progress.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Matching Projects"
          value={projects.length}
          helperText="Filtered workspace projects"
          icon={FolderKanban}
          accentClassName="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          title="Planning"
          value={counts.planning}
          helperText="Scoping & kickoff stage"
          icon={Compass}
          accentClassName="bg-sky-50 text-sky-600"
        />
        <StatCard
          title="Active"
          value={counts.active}
          helperText="Currently in delivery"
          icon={CalendarClock}
          accentClassName="bg-violet-50 text-violet-600"
        />
        <StatCard
          title="Completed"
          value={counts.completed}
          helperText="Delivered projects"
          icon={CheckCircle2}
          accentClassName="bg-emerald-50 text-emerald-600"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filters */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects by title, description, or notes..."
              className="pl-9"
            />
          </div>

          <div className="sm:col-span-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All Statuses</option>
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Filter by client"
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All Clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Projects List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Projects</CardTitle>
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading...
            </span>
          )}
        </CardHeader>
        <CardContent>
          {!loading && projects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title={
                search ||
                statusFilter !== "all" ||
                priorityFilter !== "all" ||
                clientFilter !== "all"
                  ? "No projects match your filters"
                  : "No projects created yet"
              }
              description={
                search ||
                statusFilter !== "all" ||
                priorityFilter !== "all" ||
                clientFilter !== "all"
                  ? "Adjust your search or filters to view other projects."
                  : "Create your first project and assign it to a client to track progress, deadlines, scope, and requirements."
              }
              actionLabel="Manage Clients"
              actionHref="/dashboard/clients"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Project</th>
                    <th className="py-3 pr-4">Client</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Priority</th>
                    <th className="py-3 pr-4">Progress</th>
                    <th className="py-3 pr-4">Deadline</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projects.map((proj) => (
                    <tr
                      key={proj.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3.5 pr-4">
                        <Link
                          href={`/dashboard/projects/${proj.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {proj.title}
                        </Link>
                        {proj.description && (
                          <p className="max-w-xs truncate text-xs text-slate-500">
                            {proj.description}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-xs">
                        {proj.client_id && proj.client_name ? (
                          <Link
                            href={`/dashboard/clients/${proj.client_id}`}
                            className="font-medium text-indigo-600 hover:text-indigo-700"
                          >
                            {proj.client_name}
                          </Link>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        <ProjectStatusBadge status={proj.status} />
                      </td>
                      <td className="py-3.5 pr-4">
                        <ProjectPriorityBadge priority={proj.priority} />
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-indigo-600 transition-all"
                              style={{ width: `${proj.progress}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs text-slate-600">
                            {proj.progress}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600">
                        {formatDateShort(proj.target_end_date)}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/dashboard/projects/${proj.id}`}>
                              <ExternalLink className="h-3.5 w-3.5" />
                              Workspace
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${proj.title}`}
                            onClick={() => {
                              setEditingProject(proj);
                              setModalOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${proj.title}`}
                            disabled={deletingId === proj.id}
                            onClick={() => void handleDeleteProject(proj)}
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            {deletingId === proj.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <ProjectFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveProject}
        clients={clients}
        initialProject={editingProject}
      />
    </div>
  );
}
