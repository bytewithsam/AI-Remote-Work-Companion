import Link from "next/link";
import { ArrowLeft, CheckCircle2, Globe2, ShieldCheck } from "lucide-react";

import { BrandLogo } from "@/components/shared/brand-logo";
import { Card, CardContent } from "@/components/ui/card";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footerText: string;
  footerLinkLabel: string;
  footerLinkHref: string;
}

const HIGHLIGHTS = [
  {
    icon: Globe2,
    title: "Built for global teams",
    description:
      "Bridge time zones and language barriers across international client engagements.",
  },
  {
    icon: ShieldCheck,
    title: "Clear requirements & scope",
    description:
      "Keep client briefs, decisions, tasks, and documents organized in one workspace.",
  },
  {
    icon: CheckCircle2,
    title: "Day 1 Foundation Ready",
    description:
      "Authentication UI is prepared for Supabase Auth and PostgreSQL integration.",
  },
];

export function AuthShell({
  title,
  subtitle,
  children,
  footerText,
  footerLinkLabel,
  footerLinkHref,
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/40">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-12">
        <div className="hidden flex-col justify-between border-r border-slate-200/80 bg-slate-900 p-10 text-white lg:col-span-5 lg:flex">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to home
            </Link>
            <div className="mt-10 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
                <Globe2 className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-base font-semibold">
                  AI Remote Work Companion
                </p>
                <p className="text-xs text-slate-400">
                  Remote Collaboration Platform
                </p>
              </div>
            </div>
            <h2 className="mt-10 font-display text-2xl font-bold leading-snug tracking-tight">
              One structured workspace for every international project.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Designed for freelancers, developers, agencies, and clients who
              need clarity across meetings, requirements, tasks, and documents.
            </p>
          </div>

          <div className="space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-800/40 p-3.5"
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-7 lg:px-14">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8 flex items-center justify-between lg:hidden">
              <BrandLogo />
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Home
              </Link>
            </div>

            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                {title}
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
            </div>

            <Card className="border-slate-200/90 shadow-md">
              <CardContent className="p-6">{children}</CardContent>
            </Card>

            <p className="mt-6 text-center text-sm text-slate-500">
              {footerText}{" "}
              <Link
                href={footerLinkHref}
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                {footerLinkLabel}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
