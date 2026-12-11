import { CheckSquare } from "lucide-react";

import { ModulePageShell } from "@/components/dashboard/module-page-shell";

export default function TasksPage() {
  return (
    <ModulePageShell
      title="Tasks"
      description="Manage deliverables, priorities, assignees, and approaching project deadlines across clients."
      icon={CheckSquare}
      category="Core Workspace"
      statusLabel="Layout Ready"
      highlights={[
        { label: "Pending Tasks", value: "0" },
        { label: "Completed Tasks", value: "0" },
        { label: "Due This Week", value: "0" },
      ]}
      emptyTitle="No tasks created yet"
      emptyDescription="Task creation, status workflows, and deadline reminders will appear here as backend task APIs are built out."
      primaryActionLabel="Create Task"
      secondaryNote="Deliverable tracking and deadline management workspace."
    />
  );
}
