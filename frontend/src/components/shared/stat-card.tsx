import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  helperText: string;
  icon: LucideIcon;
  accentClassName?: string;
}

export function StatCard({
  title,
  value,
  helperText,
  icon: Icon,
  accentClassName = "bg-indigo-50 text-indigo-600",
}: StatCardProps) {
  return (
    <Card className="hover:border-slate-300/90 hover:shadow-md">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {title}
            </p>
            <p className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900">
              {value}
            </p>
          </div>
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              accentClassName
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">{helperText}</p>
      </CardContent>
    </Card>
  );
}
