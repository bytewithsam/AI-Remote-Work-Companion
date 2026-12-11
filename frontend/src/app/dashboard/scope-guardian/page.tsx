import { ShieldAlert } from "lucide-react";

import { ModulePageShell } from "@/components/dashboard/module-page-shell";

export default function ScopeGuardianPage() {
  return (
    <ModulePageShell
      title="Scope Guardian"
      description="Monitor incoming client requests against agreed project scope to catch scope creep early."
      icon={ShieldAlert}
      category="AI Capability"
      statusLabel="Planned AI Module"
      highlights={[
        { label: "Module Status", value: "Planned" },
        { label: "Flagged Requests", value: "0" },
        { label: "Protected Projects", value: "0" },
      ]}
      emptyTitle="Scope Guardian is awaiting project baselines"
      emptyDescription="Once client contracts, statements of work, and change-detection rules are connected, potential scope expansions will be highlighted here."
      primaryActionLabel="Run Scope Check"
      secondaryNote="Scope drift monitoring and change-request visibility (planned capability)."
    />
  );
}
