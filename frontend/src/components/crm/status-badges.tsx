import { Badge } from "@/components/ui/badge";
import type { ClientStatus, ProjectPriority, ProjectStatus } from "@/types/api";

export function ClientStatusBadge({ status }: { status: ClientStatus | string }) {
  switch (status) {
    case "active":
      return <Badge variant="success">Active</Badge>;
    case "onboarding":
      return <Badge variant="default">Onboarding</Badge>;
    case "paused":
      return <Badge variant="warning">Paused</Badge>;
    case "archived":
      return <Badge variant="neutral">Archived</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus | string }) {
  switch (status) {
    case "planning":
      return <Badge variant="default">Planning</Badge>;
    case "active":
      return <Badge variant="success">Active</Badge>;
    case "on_hold":
      return <Badge variant="warning">On Hold</Badge>;
    case "completed":
      return <Badge variant="neutral">Completed</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

export function ProjectPriorityBadge({
  priority,
}: {
  priority: ProjectPriority | string;
}) {
  switch (priority) {
    case "urgent":
      return <Badge variant="danger">Urgent</Badge>;
    case "high":
      return <Badge variant="warning">High</Badge>;
    case "medium":
      return <Badge variant="default">Medium</Badge>;
    case "low":
      return <Badge variant="neutral">Low</Badge>;
    default:
      return <Badge variant="neutral">{priority}</Badge>;
  }
}

export function formatDateShort(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function toDateInputValue(value: string | null | undefined): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}
