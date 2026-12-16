"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { generateClientReply } from "@/lib/api";
import type {
  ClientRecord,
  ProjectRecord,
  ReplyGeneratorResponse,
  ReplyTone,
} from "@/types/api";

const REPLY_TONES: ReplyTone[] = [
  "Professional",
  "Friendly",
  "Formal",
  "Technical",
  "Negotiation",
  "Follow-up",
  "Short and direct",
];

interface ReplyGeneratorPanelProps {
  accessToken?: string;
  clients: ClientRecord[];
  projects: ProjectRecord[];
}

export function ReplyGeneratorPanel({
  accessToken,
  clients,
  projects,
}: ReplyGeneratorPanelProps) {
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientMessage, setClientMessage] = useState("");
  const [conversationContext, setConversationContext] = useState("");
  const [projectContext, setProjectContext] = useState("");
  const [tone, setTone] = useState<ReplyTone>("Professional");

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReplyGeneratorResponse | null>(null);

  // Editable draft fields
  const [draftSubject, setDraftSubject] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [copied, setCopied] = useState(false);

  const handleClientChange = (clientId: string) => {
    setSelectedClientId(clientId);
    const matched = clients.find((c) => c.id === clientId);
    if (matched) {
      setClientName(matched.name);
    }
  };

  const handleProjectChange = (projectId: string) => {
    setSelectedProjectId(projectId);
    const matched = projects.find((p) => p.id === projectId);
    if (matched) {
      if (matched.client_id && !selectedClientId) {
        handleClientChange(matched.client_id);
      }
      if (!projectContext.trim() && matched.description) {
        setProjectContext(matched.description);
      }
    }
  };

  const runGeneration = async () => {
    setError(null);
    if (!clientMessage.trim()) {
      setError("Please paste or enter the client message you want to reply to.");
      return;
    }

    setGenerating(true);
    try {
      const response = await generateClientReply(
        {
          client_message: clientMessage.trim(),
          conversation_context: conversationContext.trim() || null,
          client_id: selectedClientId || null,
          client_name: clientName.trim() || null,
          project_id: selectedProjectId || null,
          project_context: projectContext.trim() || null,
          tone,
        },
        accessToken
      );
      setResult(response);
      setDraftSubject(response.subject_suggestion ?? "");
      setDraftBody(response.reply_text);
      setCopied(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate client reply right now."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runGeneration();
  };

  const handleCopy = async () => {
    const fullText = draftSubject.trim()
      ? `Subject: ${draftSubject.trim()}\n\n${draftBody}`
      : draftBody;
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Input Form */}
      <Card className="lg:col-span-6">
        <CardHeader>
          <CardTitle>Client Reply Generator</CardTitle>
          <CardDescription>
            Provide client message, context, and tone. Pulls verified Client &
            Project records automatically when linked or matched.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reply-client-select">Saved Client (optional)</Label>
                <select
                  id="reply-client-select"
                  value={selectedClientId}
                  onChange={(e) => handleClientChange(e.target.value)}
                  disabled={generating}
                  className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Auto-detect or manual</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.company ? ` (${c.company})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reply-project-select">Saved Project (optional)</Label>
                <select
                  id="reply-project-select"
                  value={selectedProjectId}
                  onChange={(e) => handleProjectChange(e.target.value)}
                  disabled={generating}
                  className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Auto-detect or manual</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reply-client-name">Client name</Label>
                <Input
                  id="reply-client-name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. Elena Rostova"
                  disabled={generating}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reply-tone">Desired response tone</Label>
                <select
                  id="reply-tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value as ReplyTone)}
                  disabled={generating}
                  className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {REPLY_TONES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reply-client-message">Client message *</Label>
              <textarea
                id="reply-client-message"
                rows={4}
                value={clientMessage}
                onChange={(e) => setClientMessage(e.target.value)}
                placeholder="Paste the client's email or message here..."
                disabled={generating}
                required
                className="flex w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reply-conversation-ctx">Conversation context</Label>
              <textarea
                id="reply-conversation-ctx"
                rows={2}
                value={conversationContext}
                onChange={(e) => setConversationContext(e.target.value)}
                placeholder="Previous thread summary, agreed expectations, or sensitivities..."
                disabled={generating}
                className="flex w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reply-project-ctx">Project context</Label>
              <textarea
                id="reply-project-ctx"
                rows={2}
                value={projectContext}
                onChange={(e) => setProjectContext(e.target.value)}
                placeholder="Milestone status, technical constraints, or deliverable notes..."
                disabled={generating}
                className="flex w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={generating}
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating {tone} reply...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Reply Draft
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Editable Draft Output */}
      <Card className="flex flex-col lg:col-span-6">
        <CardHeader className="flex flex-row items-start justify-between space-y-0">
          <div>
            <CardTitle>Editable Reply Draft</CardTitle>
            <CardDescription>
              Review, edit, copy, or regenerate. Drafts are never sent
              automatically.
            </CardDescription>
          </div>
          {result && (
            <Badge variant="default">
              {result.tone} • {result.provider}
            </Badge>
          )}
        </CardHeader>

        <CardContent className="flex flex-1 flex-col justify-between space-y-4">
          {result ? (
            <>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="draft-subject">Subject suggestion</Label>
                  <Input
                    id="draft-subject"
                    value={draftSubject}
                    onChange={(e) => setDraftSubject(e.target.value)}
                    placeholder="Optional email subject line"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="draft-body">Reply draft (editable)</Label>
                  <textarea
                    id="draft-body"
                    rows={10}
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    className="flex w-full rounded-lg border border-input bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                {result.key_points.length > 0 && (
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Key Points Covered
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600">
                      {result.key_points.map((pt, idx) => (
                        <li key={idx}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.missing_information.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      Missing Information Detected
                    </div>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-amber-800">
                      {result.missing_information.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="flex-1"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4" />
                        Copied Draft
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy Reply
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void runGeneration()}
                    disabled={generating}
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${generating ? "animate-spin" : ""}`}
                    />
                    Regenerate
                  </Button>
                </div>
                <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Manual review required — AI Remote Work Companion never sends
                  messages to clients automatically.
                </p>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-14 text-center">
              <Sparkles className="h-7 w-7 text-indigo-500" />
              <h4 className="mt-3 font-display text-sm font-semibold text-slate-900">
                Your generated reply draft will appear here
              </h4>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                Select a tone, paste the client message, and optionally link a
                saved client or project for grounded context.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
