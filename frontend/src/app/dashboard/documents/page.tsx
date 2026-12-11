import { FileText } from "lucide-react";

import { ModulePageShell } from "@/components/dashboard/module-page-shell";

export default function DocumentsPage() {
  return (
    <ModulePageShell
      title="Documents"
      description="Centralize proposals, contracts, technical specifications, and handoff documents."
      icon={FileText}
      category="Core Workspace"
      statusLabel="Layout Ready"
      highlights={[
        { label: "Stored Documents", value: "0" },
        { label: "Client Briefs", value: "0" },
        { label: "Storage Integration", value: "Supabase Planned" },
      ]}
      emptyTitle="No documents uploaded yet"
      emptyDescription="Supabase Storage integration and document indexing will enable organized file management per client and project."
      primaryActionLabel="Upload Document"
      secondaryNote="Project document repository and specification archive."
    />
  );
}
