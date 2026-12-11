import { FileSearch } from "lucide-react";

import { ModulePageShell } from "@/components/dashboard/module-page-shell";

export default function RequirementAnalystPage() {
  return (
    <ModulePageShell
      title="Requirement Analyst"
      description="Analyze raw client briefs, emails, and call notes into structured functional and technical requirements."
      icon={FileSearch}
      category="AI Capability"
      statusLabel="Planned AI Module"
      highlights={[
        { label: "Module Status", value: "Planned" },
        { label: "Analyzed Briefs", value: "0" },
        { label: "Open Clarifications", value: "0" },
      ]}
      emptyTitle="Requirement Analyst is not connected yet"
      emptyDescription="Upload and intake workflows will arrive in upcoming phases so raw client briefs can be parsed into structured specifications."
      primaryActionLabel="Analyze Brief"
      secondaryNote="Structured requirement extraction workspace (planned capability)."
    />
  );
}
