import { CalendarClock } from "lucide-react";

import { ModulePageShell } from "@/components/dashboard/module-page-shell";

export default function MeetingsPage() {
  return (
    <ModulePageShell
      title="Meetings"
      description="Organize remote client calls, timezone-aligned agendas, transcripts, and follow-up action items."
      icon={CalendarClock}
      category="Core Workspace"
      statusLabel="Layout Ready"
      highlights={[
        { label: "Upcoming Calls", value: "0" },
        { label: "Past Meetings", value: "0" },
        { label: "Action Items Logged", value: "0" },
      ]}
      emptyTitle="No meetings scheduled"
      emptyDescription="Meeting scheduling, calendar sync, and post-call summary linking will populate this view once meeting endpoints are implemented."
      primaryActionLabel="Schedule Meeting"
      secondaryNote="Remote call schedule and meeting notes hub."
    />
  );
}
