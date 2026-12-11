import { BrainCircuit } from "lucide-react";

import { ModulePageShell } from "@/components/dashboard/module-page-shell";

export default function AIMemoryTwinPage() {
  return (
    <ModulePageShell
      title="AI Memory Twin"
      description="Long-term project knowledge base preserving decisions, client preferences, and historical context."
      icon={BrainCircuit}
      category="AI Capability"
      statusLabel="Planned AI Module"
      highlights={[
        { label: "Module Status", value: "Planned" },
        { label: "Indexed Decisions", value: "0" },
        { label: "Client Profiles", value: "0" },
      ]}
      emptyTitle="AI Memory Twin is awaiting knowledge indexing"
      emptyDescription="This module will store and recall important project decisions across meetings and documents once the memory indexing pipeline is implemented."
      primaryActionLabel="Query Memory"
      secondaryNote="Persistent project memory and recall workspace (planned capability)."
    />
  );
}
