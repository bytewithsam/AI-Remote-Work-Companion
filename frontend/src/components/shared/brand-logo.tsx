import Link from "next/link";
import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

interface BrandLogoProps {
  compact?: boolean;
  href?: string;
  className?: string;
}

export function BrandLogo({
  compact = false,
  href = "/",
  className,
}: BrandLogoProps) {
  const content = (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
        <Sparkles className="h-4 w-4" />
      </div>
      {!compact && (
        <div className="flex flex-col">
          <span className="font-display text-sm font-semibold leading-tight text-slate-900">
            AI Remote Work
          </span>
          <span className="text-[11px] font-medium tracking-wide text-slate-500">
            Companion
          </span>
        </div>
      )}
    </div>
  );

  if (!href) {
    return content;
  }

  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
