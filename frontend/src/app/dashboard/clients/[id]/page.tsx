"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CheckSquare,
  FileText,
  FolderKanban,
  Globe2,
  Loader2,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Send,
  Trash2,
} from "lucide-react";

import { ClientFormModal } from "@/components/crm/client-form-modal";
import { ProjectFormModal } from "@/components/crm/project-form-modal";
import {
  ClientStatusBadge,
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
  addClientNote,
  createProject,
  deleteClient,
  fetchClientDetail,
  updateClient,
} from "@/lib/api";
import type {
  ClientDetailResponse,
  ClientPayload,
  ProjectPayload,
} from "@/types/api";

type ClientTab =
  | "overview"
  | "projects"
  | "meetings"
  | "conversations"
  | "tasks"
  | "documents"
  | "activity";

const TABS: { id: ClientTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "projects", label: "Projects" },
  { id: "meetings", label: "Meetings" },
  { id: "conversations", label: "Conversations" },
  { id: "tasks", label: "Tasks" },
  { id: "documents", label: "Documents" },
  { id: "activity", label: "Activity History" },
];

export default function ClientDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const clientId = params?.id ?? "";

  const [detail, setDetail] = useState<ClientDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ClientTab>("overview");

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!session?.access_token || !clientId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchClientDetail(clientId, session.access_token);
      setDetail(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load client details."
      );
    } finally {
      setLoading(false);
    }
  }, [session?.access_token, clientId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleUpdateClient = async (payload: ClientPayload) => {
    if (!session?.access_token || !detail) return;
    await updateClient(detail.client.id, payload, session.access_token);
    await loadDetail();
  };

  const handleCreateProject = async (payload: ProjectPayload) => {
    if (!session?.access_token) return;
    await createProject(payload, session.access_token);
    await loadDetail();
  };

  const handleAddNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session?.access_token || !detail || !noteText.trim()) return;
    setSavingNote(true);
    setError(null);
    try {
      await addClientNote(
        detail.client.id,
        noteText.trim(),
        true,
        session.access_token
      );
      setNoteText("");
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add note.");
    } finally {
      setSavingNote(false);
    }
  };

  const handleDelete = async () => {
    if (!session?.access_token || !detail) return;
    if (!window.confirm(`Delete client "${detail.client.name}"?`)) return;
    setDeleting(true);
    try {
      await deleteClient(detail.client.id, session.access_token);
      router.push("/dashboard/clients");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete client.");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
        Loading client profile...
      </div>
    );
  }

  if (error && !detail) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/clients">
            <ArrowLeft className="h-4 w-4" />
            Back to Clients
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

  const { client, overview } = detail;

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-up">
      {/* Breadcrumb + Actions Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:flex-row lg:items-center">
        <div className="space-y-2">
          <Link
            href="/dashboard/clients"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Clients Directory
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {client.name}
            </h2>
            <ClientStatusBadge status={client.status} />
            {client.industry && <Badge variant="neutral">{client.industry}</Badge>}
          </div>
          <p className="text-sm text-slate-500">
            {client.company ? `${client.company} • ` : ""}
            {client.country || "Global"} ({client.preferred_language.toUpperCase()} •{" "}
            {client.timezone})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditModalOpen(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Client
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setProjectModalOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" />
            New Project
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

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map((tab) => {
          const countMap: Record<ClientTab, number | null> = {
            overview: null,
            projects: overview.total_projects,
            meetings: overview.meetings_count,
            conversations: overview.conversations_count,
            tasks: overview.tasks_count,
            documents: overview.documents_count,
            activity: detail.activities.length,
          };
          const count = countMap[tab.id];
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span>{tab.label}</span>
              {count !== null && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Overview Section */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle>Contact & Profile Details</CardTitle>
                <CardDescription>
                  Primary contact metadata and regional context.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 text-slate-400" />
                  <div>
                    <p className="text-xs text-slate-400">Email</p>
                    <p className="font-medium text-slate-900">
                      {client.email || "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 text-slate-400" />
                  <div>
                    <p className="text-xs text-slate-400">Phone</p>
                    <p className="font-medium text-slate-900">
                      {client.phone || "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Globe2 className="mt-0.5 h-4 w-4 text-slate-400" />
                  <div>
                    <p className="text-xs text-slate-400">Country & Timezone</p>
                    <p className="font-medium text-slate-900">
                      {client.country || "—"} • {client.timezone}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Preferred Language</p>
                  <p className="font-medium text-slate-900">
                    {client.preferred_language.toUpperCase()}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Communication Preferences</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-400">Preferred Channel</p>
                  <p className="mt-0.5 font-medium capitalize text-slate-900">
                    {client.communication_preferences.preferred_channel}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Meeting Cadence</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {client.communication_preferences.meeting_cadence || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Working Hours</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {client.communication_preferences.working_hours || "—"}
                  </p>
                </div>
                {client.communication_preferences.language_notes && (
                  <div className="sm:col-span-3">
                    <p className="text-xs text-slate-400">Language Notes</p>
                    <p className="mt-0.5 text-sm text-slate-700">
                      {client.communication_preferences.language_notes}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Saved Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {client.notes || "No notes added for this client yet."}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle>Workspace Summary</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Total Projects</p>
                  <p className="mt-1 font-display text-xl font-bold text-slate-900">
                    {overview.total_projects}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Active Projects</p>
                  <p className="mt-1 font-display text-xl font-bold text-emerald-600">
                    {overview.active_projects}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Meetings</p>
                  <p className="mt-1 font-display text-xl font-bold text-slate-900">
                    {overview.meetings_count}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Tasks</p>
                  <p className="mt-1 font-display text-xl font-bold text-slate-900">
                    {overview.tasks_count}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Add Client Note</CardTitle>
                <CardDescription>
                  Appends to client notes and records an activity entry.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddNote} className="space-y-3">
                  <textarea
                    rows={3}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Write a call takeaway, billing update, or stakeholder note..."
                    disabled={savingNote}
                    className="flex w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={savingNote || !noteText.trim()}
                    className="w-full"
                  >
                    {savingNote ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Saving note...
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        Add Note
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Projects Section */}
      {activeTab === "projects" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Linked Projects</CardTitle>
              <CardDescription>
                All projects assigned to {client.name}.
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setProjectModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Assign Project
            </Button>
          </CardHeader>
          <CardContent>
            {detail.projects.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No projects linked to this client"
                description="Create a project and assign it to this client to track timelines, status, and deliverables."
              />
            ) : (
              <div className="space-y-3">
                {detail.projects.map((proj) => (
                  <Link
                    key={proj.id}
                    href={`/dashboard/projects/${proj.id}`}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-200 hover:bg-slate-50/70 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{proj.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Deadline: {formatDateShort(proj.target_end_date)} •
                        Progress: {proj.progress}%
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <ProjectPriorityBadge priority={proj.priority} />
                      <ProjectStatusBadge status={proj.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Meetings Section */}
      {activeTab === "meetings" && (
        <Card>
          <CardHeader>
            <CardTitle>Meetings</CardTitle>
            <CardDescription>Saved meetings linked to {client.name}.</CardDescription>
          </CardHeader>
          <CardContent>
            {detail.meetings.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="No meetings recorded for this client"
                description="Meetings linked to this client in PostgreSQL will appear here automatically."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {detail.meetings.map((m) => (
                  <li key={m.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-slate-900">{m.title}</p>
                      <p className="text-xs text-slate-500">
                        {formatDateShort(m.scheduled_at)} • {m.duration_minutes} min
                      </p>
                    </div>
                    <Badge variant="neutral">{m.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* Conversations Section */}
      {activeTab === "conversations" && (
        <Card>
          <CardHeader>
            <CardTitle>Conversations</CardTitle>
            <CardDescription>AI and workspace threads linked to {client.name}.</CardDescription>
          </CardHeader>
          <CardContent>
            {detail.conversations.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No conversations logged yet"
                description="Saved conversations linked to this client will appear here once AI chat threads are created."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {detail.conversations.map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-3 text-sm">
                    <span className="font-medium text-slate-900">{c.title}</span>
                    <Badge variant="neutral">{c.channel}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tasks Section */}
      {activeTab === "tasks" && (
        <Card>
          <CardHeader>
            <CardTitle>Tasks</CardTitle>
            <CardDescription>Deliverables assigned to {client.name}.</CardDescription>
          </CardHeader>
          <CardContent>
            {detail.tasks.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                title="No tasks linked to this client"
                description="Tasks associated with this client in PostgreSQL will appear here."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {detail.tasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-slate-900">{t.title}</p>
                      <p className="text-xs text-slate-500">
                        Due: {formatDateShort(t.due_date)}
                      </p>
                    </div>
                    <Badge variant="neutral">{t.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* Documents Section */}
      {activeTab === "documents" && (
        <Card>
          <CardHeader>
            <CardTitle>Documents</CardTitle>
            <CardDescription>Contracts, briefs, and files linked to {client.name}.</CardDescription>
          </CardHeader>
          <CardContent>
            {detail.documents.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No documents linked to this client"
                description="Saved client documents in PostgreSQL will be listed here."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {detail.documents.map((d) => (
                  <li key={d.id} className="flex items-center justify-between py-3 text-sm">
                    <span className="font-medium text-slate-900">{d.title}</span>
                    <Badge variant="neutral">{d.doc_type}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* Activity History Section */}
      {activeTab === "activity" && (
        <Card>
          <CardHeader>
            <CardTitle>Activity History</CardTitle>
            <CardDescription>
              Chronological record of client updates, notes, and project events.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {detail.activities.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No activity recorded yet"
                description="Actions on this client and its projects will appear here."
              />
            ) : (
              <ol className="space-y-4">
                {detail.activities.map((act) => (
                  <li
                    key={act.id}
                    className="flex items-start justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="default" className="text-[10px]">
                          {act.action_type.replace(/_/g, " ")}
                        </Badge>
                        <p className="text-sm font-semibold text-slate-900">
                          {act.title}
                        </p>
                      </div>
                      {act.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {act.description}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">
                      {formatDateShort(act.created_at)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      )}

      <ClientFormModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSubmit={handleUpdateClient}
        initialClient={client}
      />

      <ProjectFormModal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        onSubmit={handleCreateProject}
        clients={[client]}
        defaultClientId={client.id}
      />
    </div>
  );
}
