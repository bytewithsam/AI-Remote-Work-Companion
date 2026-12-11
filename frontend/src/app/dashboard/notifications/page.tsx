import { Bell } from "lucide-react";

import { ModulePageShell } from "@/components/dashboard/module-page-shell";

export default function NotificationsPage() {
  return (
    <ModulePageShell
      title="Notifications"
      description="Stay informed on upcoming meetings, deadline reminders, and scope alerts."
      icon={Bell}
      category="System"
      statusLabel="Layout Ready"
      highlights={[
        { label: "Unread Alerts", value: "0" },
        { label: "Deadline Reminders", value: "0" },
        { label: "Digest Mode", value: "Not Configured" },
      ]}
      emptyTitle="You are all caught up"
      emptyDescription="Workspace notifications will appear here once client events, meeting reminders, and task alerts are enabled."
      secondaryNote="Central notification inbox for workspace events."
    />
  );
}
