import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Bot,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  FileSearch,
  FileText,
  Globe2,
  Languages,
  LayoutDashboard,
  Layers,
  ShieldAlert,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";

import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const CORE_FEATURES = [
  {
    icon: LayoutDashboard,
    title: "Unified Dashboard",
    description:
      "Track clients, active projects, upcoming meetings, tasks, and deadlines in one structured workspace.",
  },
  {
    icon: Users,
    title: "Client Management",
    description:
      "Organize international client contacts, time zones, project briefs, and engagement details.",
  },
  {
    icon: Bot,
    title: "AI Chat Agent",
    description:
      "Ask context-aware questions about project milestones, deliverables, and client communications.",
  },
  {
    icon: CalendarClock,
    title: "Meetings Workspace",
    description:
      "Schedule cross-timezone calls, track agendas, and keep meeting outcomes connected to tasks.",
  },
  {
    icon: Languages,
    title: "Live AI Interpreter",
    description:
      "Reduce language friction during international client calls with planned real-time translation support.",
  },
  {
    icon: BrainCircuit,
    title: "AI Memory Twin",
    description:
      "Preserve long-term project context, technical decisions, and client preferences across engagements.",
  },
  {
    icon: FileSearch,
    title: "Requirement Analyst",
    description:
      "Transform unstructured client messages and briefs into organized, actionable specifications.",
  },
  {
    icon: ShieldAlert,
    title: "Scope Guardian",
    description:
      "Spot out-of-scope requests early before unplanned changes impact delivery timelines.",
  },
  {
    icon: CheckSquare,
    title: "Tasks & Deadlines",
    description:
      "Prioritize deliverables, monitor pending vs. completed work, and keep milestones on track.",
  },
  {
    icon: FileText,
    title: "Documents Hub",
    description:
      "Store proposals, statements of work, technical specs, and handoff files alongside projects.",
  },
  {
    icon: Bell,
    title: "Smart Notifications",
    description:
      "Stay ahead of upcoming calls, requirement changes, and approaching project deadlines.",
  },
  {
    icon: Layers,
    title: "Workspace Settings",
    description:
      "Manage account profile, time zone preferences, API health, and platform configuration.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Create your workspace",
    description:
      "Sign up as a freelancer, developer, agency, or client and configure your time zone and preferences.",
  },
  {
    step: "02",
    title: "Onboard clients & projects",
    description:
      "Centralize client profiles, project goals, and key documents instead of scattering them across tools.",
  },
  {
    step: "03",
    title: "Run aligned meetings",
    description:
      "Coordinate cross-border calls and prepare for real-time multilingual interpretation and structured notes.",
  },
  {
    step: "04",
    title: "Structure requirements & guard scope",
    description:
      "Turn raw client feedback into clear tasks while flagging scope additions before work drifts.",
  },
  {
    step: "05",
    title: "Track execution from one hub",
    description:
      "Monitor pending tasks, upcoming deadlines, and project memory through a clean daily dashboard.",
  },
];

const BENEFITS = [
  {
    audience: "For Freelancers & Consultants",
    headline: "Eliminate context switching across client tools",
    points: [
      "Keep every client brief, meeting schedule, and deliverable in one workspace.",
      "Protect project margins by documenting scope boundaries clearly.",
      "Maintain professional clarity with international clients across time zones.",
    ],
  },
  {
    audience: "For Developers & Agencies",
    headline: "Turn ambiguous feedback into structured delivery",
    points: [
      "Organize requirements before engineering hours are spent on guesswork.",
      "Keep shared memory of architectural decisions and client approvals.",
      "Track pending tasks, deadlines, and project documentation cleanly.",
    ],
  },
  {
    audience: "For International Clients",
    headline: "Collaborate smoothly without language or process gaps",
    points: [
      "Bridge cross-language communication barriers during remote meetings.",
      "Gain transparent visibility into milestones, tasks, and deliverables.",
      "Reduce misunderstandings caused by fragmented email and chat threads.",
    ],
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo />

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#introduction" className="transition-colors hover:text-slate-900">
              Overview
            </a>
            <a href="#features" className="transition-colors hover:text-slate-900">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-slate-900">
              How It Works
            </a>
            <a href="#benefits" className="transition-colors hover:text-slate-900">
              Benefits
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">
                Get started
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-white via-slate-50/70 to-slate-50">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100/70 via-transparent to-transparent" />
          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="mx-auto max-w-3xl text-center animate-fade-up">
              <Badge variant="default" className="mb-5 px-3 py-1">
                <Sparkles className="h-3.5 w-3.5" />
                Day 1 Foundation • Next.js + FastAPI + PostgreSQL
              </Badge>
              <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                Smarter Remote Collaboration for{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  Global Teams & Clients
                </span>
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                AI Remote Work Companion brings client management, meetings,
                tasks, documents, and upcoming AI workflows together in one
                focused SaaS workspace built for freelancers, developers,
                agencies, and international clients.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button asChild size="lg">
                  <Link href="/dashboard">
                    Open Dashboard Workspace
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/signup">Create Free Account</Link>
                </Button>
              </div>
            </div>

            {/* Clean Architectural Preview Card (no fake analytics) */}
            <div className="mx-auto mt-14 max-w-5xl rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xl shadow-slate-200/50 sm:p-4">
              <div className="flex items-center justify-between border-b border-slate-100 px-3 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="ml-2 text-xs font-medium text-slate-400">
                    workspace.airemotework.app/dashboard
                  </span>
                </div>
                <Badge variant="neutral">12 Core Modules Structured</Badge>
              </div>

              <div className="grid grid-cols-1 gap-4 pt-4 md:grid-cols-12">
                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 md:col-span-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Workspace Navigation
                  </p>
                  <ul className="mt-3 space-y-2 text-xs font-medium text-slate-600">
                    <li className="flex items-center justify-between rounded-lg bg-indigo-50 px-2.5 py-1.5 text-indigo-700">
                      <span>Dashboard</span>
                      <span className="text-[10px] font-semibold">Live</span>
                    </li>
                    <li className="flex items-center justify-between px-2.5 py-1">
                      <span>Clients & Projects</span>
                      <span className="text-[10px] text-slate-400">Layout</span>
                    </li>
                    <li className="flex items-center justify-between px-2.5 py-1">
                      <span>AI Chat Agent</span>
                      <span className="text-[10px] text-slate-400">Planned</span>
                    </li>
                    <li className="flex items-center justify-between px-2.5 py-1">
                      <span>Live AI Interpreter</span>
                      <span className="text-[10px] text-slate-400">Planned</span>
                    </li>
                    <li className="flex items-center justify-between px-2.5 py-1">
                      <span>Requirement Analyst</span>
                      <span className="text-[10px] text-slate-400">Planned</span>
                    </li>
                    <li className="flex items-center justify-between px-2.5 py-1">
                      <span>Scope Guardian</span>
                      <span className="text-[10px] text-slate-400">Planned</span>
                    </li>
                  </ul>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-slate-100 bg-white p-5 md:col-span-8">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-display text-base font-semibold text-slate-900">
                          Centralized Command Center
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Clean architecture connected to FastAPI REST endpoints
                          and PostgreSQL via Supabase.
                        </p>
                      </div>
                      <Badge variant="success">Foundation Ready</Badge>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {[
                        { label: "Total Clients", value: "0" },
                        { label: "Active Projects", value: "0" },
                        { label: "Upcoming Meetings", value: "0" },
                        { label: "Pending Tasks", value: "0" },
                        { label: "Completed Tasks", value: "0" },
                        { label: "AI Modules", value: "5 Planned" },
                      ].map((metric) => (
                        <div
                          key={metric.label}
                          className="rounded-lg border border-slate-100 bg-slate-50/60 p-3"
                        >
                          <p className="text-[11px] font-medium text-slate-500">
                            {metric.label}
                          </p>
                          <p className="mt-1 font-display text-lg font-bold text-slate-900">
                            {metric.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between rounded-lg border border-indigo-100 bg-indigo-50/50 px-3.5 py-2.5 text-xs text-indigo-900">
                    <span>
                      Real-time backend health and empty-state API integration
                      ready out of the box.
                    </span>
                    <Link
                      href="/dashboard"
                      className="ml-3 shrink-0 font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Launch →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Product Introduction */}
        <section id="introduction" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Badge variant="neutral">Why AI Remote Work Companion</Badge>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
                Remote projects fail when context is scattered across tools
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                Freelancers, developers, and agencies working with international
                clients juggle emails, chats, video calls, spreadsheets, and
                documents. Critical requirements get buried, language nuances
                cause delays, and unrecorded scope changes erode trust.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                AI Remote Work Companion establishes one calm, structured
                workspace where client collaboration, project memory, tasks, and
                AI assistance work together seamlessly.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
              {[
                {
                  icon: Globe2,
                  title: "Cross-Border Clarity",
                  desc: "Designed specifically for multi-timezone, multilingual client relationships.",
                },
                {
                  icon: FileSearch,
                  title: "Structured Requirements",
                  desc: "Move from messy client threads to traceable project specifications.",
                },
                {
                  icon: ShieldAlert,
                  title: "Scope Protection",
                  desc: "Keep agreed deliverables visible and surface scope drift early.",
                },
                {
                  icon: Zap,
                  title: "Modular SaaS Stack",
                  desc: "Built on Next.js App Router, Python FastAPI, and Supabase PostgreSQL.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} className="border-slate-200/80">
                    <CardContent className="p-5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="mt-3 font-display text-sm font-semibold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {item.desc}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Main Features */}
        <section
          id="features"
          className="border-y border-slate-200/80 bg-white py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="default">Platform Architecture</Badge>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
                12 purpose-built modules in one workspace
              </h2>
              <p className="mt-3 text-sm text-slate-600 sm:text-base">
                Every core workflow needed for international remote delivery is
                mapped into a clean, extensible dashboard architecture.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CORE_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card
                    key={feature.title}
                    className="border-slate-200/80 hover:border-indigo-200 hover:shadow-md"
                  >
                    <CardContent className="p-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-indigo-600">
                          <Icon className="h-4 w-4" />
                        </div>
                        <h3 className="font-display text-sm font-semibold text-slate-900">
                          {feature.title}
                        </h3>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-slate-500 sm:text-sm">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="neutral">Workflow</Badge>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
              How AI Remote Work Companion works
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              A predictable five-step workflow from client onboarding to project
              delivery.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-5">
            {WORKFLOW_STEPS.map((item) => (
              <Card key={item.step} className="border-slate-200/80">
                <CardContent className="p-5">
                  <span className="font-mono text-xs font-semibold text-indigo-600">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 font-display text-sm font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Benefits */}
        <section
          id="benefits"
          className="border-t border-slate-200/80 bg-white py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="success">Built for Collaboration</Badge>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
                Designed around every stakeholder in remote work
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {BENEFITS.map((group) => (
                <Card key={group.audience} className="border-slate-200/90">
                  <CardContent className="p-6">
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                      {group.audience}
                    </p>
                    <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
                      {group.headline}
                    </h3>
                    <ul className="mt-4 space-y-3">
                      {group.points.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-2.5 text-sm text-slate-600"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-2xl bg-slate-900 px-6 py-12 text-center text-white shadow-xl sm:px-12">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to explore the workspace foundation?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
              Inspect the dashboard shell, authentication flows, and live
              FastAPI backend integration right now.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg">
                <Link href="/dashboard">
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 hover:text-white"
              >
                <Link href="/login">View Login Flow</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <BrandLogo />
            <p className="mt-2 text-xs text-slate-500">
              AI-powered platform for smarter remote work and international
              collaboration.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500">
            <Link href="/dashboard" className="hover:text-slate-900">
              Dashboard
            </Link>
            <Link href="/login" className="hover:text-slate-900">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-slate-900">
              Sign up
            </Link>
            <Link href="/forgot-password" className="hover:text-slate-900">
              Reset password
            </Link>
            <span className="text-slate-400">
              © {new Date().getFullYear()} AI Remote Work Companion • MIT License
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
