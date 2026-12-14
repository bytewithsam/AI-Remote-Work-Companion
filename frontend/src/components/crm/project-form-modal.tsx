"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";

import { toDateInputValue } from "@/components/crm/status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  ClientRecord,
  ProjectPayload,
  ProjectPriority,
  ProjectRecord,
  ProjectStatus,
} from "@/types/api";

interface ProjectFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: ProjectPayload) => Promise<void>;
  clients: ClientRecord[];
  initialProject?: ProjectRecord | null;
  defaultClientId?: string | null;
}

export function ProjectFormModal({
  open,
  onClose,
  onSubmit,
  clients,
  initialProject,
  defaultClientId = null,
}: ProjectFormModalProps) {
  const isEditing = Boolean(initialProject);

  const [title, setTitle] = useState("");
  const [clientId, setClientId] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("planning");
  const [priority, setPriority] = useState<ProjectPriority>("medium");
  const [progress, setProgress] = useState(0);
  const [startDate, setStartDate] = useState("");
  const [deadline, setDeadline] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialProject) {
      setTitle(initialProject.title);
      setClientId(initialProject.client_id ?? "");
      setDescription(initialProject.description ?? "");
      setStatus(initialProject.status);
      setPriority(initialProject.priority);
      setProgress(initialProject.progress);
      setStartDate(toDateInputValue(initialProject.start_date));
      setDeadline(toDateInputValue(initialProject.target_end_date));
      setNotes(initialProject.notes ?? "");
    } else {
      setTitle("");
      setClientId(defaultClientId ?? "");
      setDescription("");
      setStatus("planning");
      setPriority("medium");
      setProgress(0);
      setStartDate("");
      setDeadline("");
      setNotes("");
    }
  }, [open, initialProject, defaultClientId]);

  if (!open) return null;

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Project title is required.");
      return;
    }

    if (startDate && deadline && deadline < startDate) {
      setError("Project deadline cannot be earlier than start date.");
      return;
    }

    const payload: ProjectPayload = {
      title: title.trim(),
      client_id: clientId || null,
      description: description.trim() || null,
      status,
      priority,
      progress: status === "completed" ? 100 : Math.min(100, Math.max(0, progress)),
      start_date: startDate ? `${startDate}T00:00:00Z` : null,
      target_end_date: deadline ? `${deadline}T23:59:59Z` : null,
      notes: notes.trim() || null,
    };

    setSubmitting(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save project.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {isEditing ? "Edit Project" : "Create New Project"}
            </h2>
            <p className="text-xs text-slate-500">
              Assign a client, configure timeline, status, priority, and notes.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4 p-6" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="project-title">Project title *</Label>
              <Input
                id="project-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Multi-Currency Checkout Portal"
                disabled={submitting}
                required
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="project-client">Assigned client</Label>
              <select
                id="project-client"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                disabled={submitting}
                className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Unassigned (Internal / Draft)</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.company ? ` — ${c.company}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="project-status">Project status</Label>
              <select
                id="project-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                disabled={submitting}
                className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="project-priority">Project priority</Label>
              <select
                id="project-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as ProjectPriority)}
                disabled={submitting}
                className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="project-start">Start date</Label>
              <Input
                id="project-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="project-deadline">Project deadline</Label>
              <Input
                id="project-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="project-progress">Progress (%)</Label>
                <span className="font-mono text-xs font-semibold text-indigo-600">
                  {status === "completed" ? 100 : progress}%
                </span>
              </div>
              <input
                id="project-progress"
                type="range"
                min={0}
                max={100}
                step={5}
                value={status === "completed" ? 100 : progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                disabled={submitting || status === "completed"}
                className="h-2 w-full cursor-pointer accent-indigo-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-description">Project description</Label>
            <textarea
              id="project-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deliverables, technical scope, and client goals..."
              disabled={submitting}
              className="flex w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-notes">Project notes</Label>
            <textarea
              id="project-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal milestones, dependencies, or client reminders..."
              disabled={submitting}
              className="flex w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : isEditing ? (
                "Save Project"
              ) : (
                "Create Project"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
