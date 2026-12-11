import { Bot } from "lucide-react";

import { ModulePageShell } from "@/components/dashboard/module-page-shell";

export default function AIChatAgentPage() {
  return (
    <ModulePageShell
      title="AI Chat Agent"
      description="Context-aware assistant designed to answer questions across your clients, tasks, meetings, and documents."
      icon={Bot}
      category="AI Capability"
      statusLabel="Planned AI Module"
      highlights={[
        { label: "Module Status", value: "Planned" },
        { label: "Connected Context", value: "0 Sources" },
        { label: "Conversation Threads", value: "0" },
      ]}
      emptyTitle="AI Chat Agent is scheduled for a future phase"
      emptyDescription="This Day 1 page establishes the workspace route and layout only. Model inference, prompt orchestration, and project-context retrieval are not active yet."
      primaryActionLabel="Start Conversation"
      secondaryNote="Conversational workspace for project-aware AI assistance (not yet active)."
    />
  );
}
