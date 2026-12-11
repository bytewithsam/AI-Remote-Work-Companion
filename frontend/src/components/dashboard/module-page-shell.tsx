import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ModuleHighlight {
  label: string;
  value: string;
}

interface ModulePageShellProps {
  title: string;
  description: string;
  icon: LucideIcon;
  category: "Core Workspace" | "AI Capability" | "System";
  statusLabel: "Layout Ready" | "Planned AI Module";
  highlights: ModuleHighlight[];
  emptyTitle: string;
  emptyDescription: string;
  primaryActionLabel?: string;
  secondaryNote: string;
}

export function ModulePageShell({
  title,
  description,
  icon: Icon,
  category,
  statusLabel,
  highlights,
  emptyTitle,
  emptyDescription,
  primaryActionLabel,
  secondaryNote,
}: ModulePageShellProps) {
  const isAi = category === "AI Capability";

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
                {title}
              </h2>
              <Badge variant={isAi ? "default" : "neutral"}>{statusLabel}</Badge>
            </div>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {primaryActionLabel && (
            <Button type="button" variant="outline" disabled>
              {primaryActionLabel} (Upcoming)
            </Button>
          )}
          <Button asChild variant="secondary">
            <Link href="/dashboard">Back to Overview</Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {highlights.map((item) => (
          <Card key={item.label}>
            <CardContent className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                {item.label}
              </p>
              <p className="mt-2 font-display text-xl font-semibold text-slate-900">
                {item.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{title} Workspace</CardTitle>
          <CardDescription>{secondaryNote}</CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={Icon}
            title={emptyTitle}
            description={emptyDescription}
            actionLabel="Return to Dashboard"
            actionHref="/dashboard"
          />
        </CardContent>
      </Card>
    </div>
  );
}
