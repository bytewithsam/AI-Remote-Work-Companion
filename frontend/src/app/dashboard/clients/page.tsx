import { Users } from "lucide-react";

import { ModulePageShell } from "@/components/dashboard/module-page-shell";

export default function ClientsPage() {
  return (
    <ModulePageShell
      title="Clients"
      description="Manage international client contacts, companies, time zones, and linked remote projects."
      icon={Users}
      category="Core Workspace"
      statusLabel="Layout Ready"
      highlights={[
        { label: "Total Clients", value: "0" },
        { label: "Active Retainers", value: "0" },
        { label: "Time Zones Tracked", value: "0" },
      ]}
      emptyTitle="No client records yet"
      emptyDescription="Client onboarding forms and PostgreSQL persistence will be connected in upcoming milestones. Client profiles, communication preferences, and linked projects will live here."
      primaryActionLabel="Add Client"
      secondaryNote="Client directory and project association workspace."
    />
  );
}
