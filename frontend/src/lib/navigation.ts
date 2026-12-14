import {
  Bell,
  Bot,
  BrainCircuit,
  CalendarClock,
  CheckSquare,
  FileSearch,
  FileText,
  FolderKanban,
  Languages,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface DashboardNavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  section: "workspace" | "ai" | "system";
  badge?: string;
}

export const DASHBOARD_NAV_ITEMS: DashboardNavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    section: "workspace",
  },
  {
    title: "Clients",
    href: "/dashboard/clients",
    icon: Users,
    section: "workspace",
  },
  {
    title: "Projects",
    href: "/dashboard/projects",
    icon: FolderKanban,
    section: "workspace",
  },
  {
    title: "AI Chat Agent",
    href: "/dashboard/ai-chat",
    icon: Bot,
    section: "ai",
    badge: "Planned",
  },
  {
    title: "Meetings",
    href: "/dashboard/meetings",
    icon: CalendarClock,
    section: "workspace",
  },
  {
    title: "Live AI Interpreter",
    href: "/dashboard/interpreter",
    icon: Languages,
    section: "ai",
    badge: "Planned",
  },
  {
    title: "AI Memory Twin",
    href: "/dashboard/memory-twin",
    icon: BrainCircuit,
    section: "ai",
    badge: "Planned",
  },
  {
    title: "Requirement Analyst",
    href: "/dashboard/requirement-analyst",
    icon: FileSearch,
    section: "ai",
    badge: "Planned",
  },
  {
    title: "Scope Guardian",
    href: "/dashboard/scope-guardian",
    icon: ShieldAlert,
    section: "ai",
    badge: "Planned",
  },
  {
    title: "Tasks",
    href: "/dashboard/tasks",
    icon: CheckSquare,
    section: "workspace",
  },
  {
    title: "Documents",
    href: "/dashboard/documents",
    icon: FileText,
    section: "workspace",
  },
  {
    title: "Notifications",
    href: "/dashboard/notifications",
    icon: Bell,
    section: "system",
  },
  {
    title: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
    section: "system",
  },
];
