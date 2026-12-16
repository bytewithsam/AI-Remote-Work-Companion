"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  Check,
  Copy,
  Eraser,
  FolderKanban,
  Loader2,
  MessageSquarePlus,
  PanelLeft,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Users,
  Wrench,
} from "lucide-react";

import { FormattedAiContent } from "@/components/ai/formatted-ai-content";
import { ReplyGeneratorPanel } from "@/components/ai/reply-generator-panel";
import { formatDateShort } from "@/components/crm/status-badges";
import { useAuth } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  clearConversationMessages,
  createConversation,
  deleteConversation,
  fetchAiStatus,
  fetchClients,
  fetchConversationDetail,
  fetchConversations,
  fetchProjects,
  regenerateChatResponse,
  sendChatMessage,
} from "@/lib/api";
import type {
  AIStatusResponse,
  ChatMessageRecord,
  ClientRecord,
  ConversationSummary,
  ProjectRecord,
} from "@/types/api";

type WorkspaceTab = "chat" | "reply";

const SUGGESTED_PROMPTS = [
  "Write a professional reply to my client about the project deadline.",
  "Summarize the current status and deadline of my active projects.",
  "Draft a follow-up note checking on pending client feedback.",
];

export default function AIChatAgentPage() {
  const { session } = useAuth();
  const token = session?.access_token;

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("chat");
  const [aiStatus, setAiStatus] = useState<AIStatusResponse | null>(null);
  const [toolsExpanded, setToolsExpanded] = useState(false);

  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);

  // Conversations & active thread
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConv, setActiveConv] = useState<ConversationSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [loadingSidebar, setLoadingSidebar] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Composer state
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [promptInput, setPromptInput] = useState("");
  const [sending, setSending] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending]);

  const loadBootstrap = useCallback(async () => {
    if (!token) {
      setLoadingSidebar(false);
      return;
    }
    setLoadingSidebar(true);
    try {
      const [statusRes, convRes, clientRes, projRes] = await Promise.all([
        fetchAiStatus(token),
        fetchConversations(token),
        fetchClients(undefined, token),
        fetchProjects(undefined, token),
      ]);
      setAiStatus(statusRes);
      setConversations(convRes.items);
      setClients(clientRes.items);
      setProjects(projRes.items);

      if (convRes.items.length > 0 && !activeConv) {
        const firstId = convRes.items[0].id;
        setLoadingThread(true);
        const detail = await fetchConversationDetail(firstId, token);
        setActiveConv(detail.conversation);
        setMessages(detail.messages);
        setSelectedClientId(detail.conversation.client_id ?? "");
        setSelectedProjectId(detail.conversation.project_id ?? "");
        setLoadingThread(false);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load AI workspace."
      );
    } finally {
      setLoadingSidebar(false);
    }
  }, [token, activeConv]);

  useEffect(() => {
    void loadBootstrap();
    // Only run once per token change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleSelectConversation = async (convId: string) => {
    if (!token) return;
    setError(null);
    setLoadingThread(true);
    setMobileSidebarOpen(false);
    try {
      const detail = await fetchConversationDetail(convId, token);
      setActiveConv(detail.conversation);
      setMessages(detail.messages);
      setSelectedClientId(detail.conversation.client_id ?? "");
      setSelectedProjectId(detail.conversation.project_id ?? "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load conversation."
      );
    } finally {
      setLoadingThread(false);
    }
  };

  const handleNewConversation = async () => {
    if (!token) return;
    setError(null);
    setMobileSidebarOpen(false);
    try {
      const created = await createConversation(
        {
          title: "New Conversation",
          client_id: selectedClientId || null,
          project_id: selectedProjectId || null,
        },
        token
      );
      setConversations((prev) => [created, ...prev]);
      setActiveConv(created);
      setMessages([]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to start new conversation."
      );
    }
  };

  const handleSendMessage = async (textOverride?: string) => {
    if (!token) return;
    const text = (textOverride ?? promptInput).trim();
    if (!text) return;

    setError(null);
    setSending(true);
    try {
      let targetConv = activeConv;
      if (!targetConv) {
        targetConv = await createConversation(
          {
            title: "New Conversation",
            client_id: selectedClientId || null,
            project_id: selectedProjectId || null,
          },
          token
        );
        setActiveConv(targetConv);
      }

      const exchange = await sendChatMessage(
        targetConv.id,
        {
          content: text,
          client_id: selectedClientId || null,
          project_id: selectedProjectId || null,
        },
        token
      );

      setPromptInput("");
      setActiveConv(exchange.conversation);
      setMessages((prev) => [
        ...prev,
        exchange.user_message,
        exchange.assistant_message,
      ]);
      setConversations((prev) => {
        const filtered = prev.filter((c) => c.id !== exchange.conversation.id);
        return [exchange.conversation, ...filtered];
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate AI response."
      );
    } finally {
      setSending(false);
    }
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void handleSendMessage();
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!sending && promptInput.trim()) {
        void handleSendMessage();
      }
    }
  };

  const handleRegenerate = async () => {
    if (!token || !activeConv) return;
    setError(null);
    setRegenerating(true);
    try {
      const exchange = await regenerateChatResponse(activeConv.id, token);
      setActiveConv(exchange.conversation);
      setMessages((prev) => {
        const lastUserIdx = [...prev]
          .reverse()
          .findIndex((m) => m.sender_role === "user");
        if (lastUserIdx === -1) return prev;
        const cutIndex = prev.length - 1 - lastUserIdx;
        return [...prev.slice(0, cutIndex + 1), exchange.assistant_message];
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to regenerate response."
      );
    } finally {
      setRegenerating(false);
    }
  };

  const handleClearConversation = async () => {
    if (!token || !activeConv) return;
    if (!window.confirm("Clear all messages in this conversation?")) return;
    setError(null);
    try {
      const updated = await clearConversationMessages(activeConv.id, token);
      setActiveConv(updated);
      setMessages([]);
      setConversations((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to clear conversation."
      );
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    if (!token) return;
    if (!window.confirm("Delete this conversation permanently?")) return;
    setError(null);
    try {
      await deleteConversation(convId, token);
      const remaining = conversations.filter((c) => c.id !== convId);
      setConversations(remaining);
      if (activeConv?.id === convId) {
        if (remaining.length > 0) {
          void handleSelectConversation(remaining[0].id);
        } else {
          setActiveConv(null);
          setMessages([]);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete conversation."
      );
    }
  };

  const handleCopyMessage = async (msg: ChatMessageRecord) => {
    await navigator.clipboard.writeText(msg.content);
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const hasUserMessages = messages.some((m) => m.sender_role === "user");

  return (
    <div className="mx-auto max-w-7xl space-y-5 animate-fade-up">
      {/* Top Header & Mode Switcher */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:flex-row lg:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
                Central AI Chat Agent
              </h2>
              {aiStatus && (
                <Badge variant={aiStatus.configured ? "success" : "warning"}>
                  {aiStatus.configured
                    ? `${aiStatus.provider} • ${aiStatus.model}`
                    : `${aiStatus.provider} API key missing`}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Context-grounded assistant and client reply generator connected to
              your Profile, Clients, and Projects.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("chat")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "chat"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              AI Chat Agent
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("reply")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "reply"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Reply Generator
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setToolsExpanded((prev) => !prev)}
          >
            <Wrench className="h-3.5 w-3.5" />
            Agent Tools
          </Button>
        </div>
      </div>

      {/* Extensible Agent Architecture / Tools Overview */}
      {toolsExpanded && aiStatus && (
        <Card className="border-indigo-100 bg-indigo-50/30 p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Extensible Agent Tool Registry
              </h3>
              <p className="text-xs text-slate-500">
                Active tools retrieve verified data today; planned interfaces
                reserve clean hooks for upcoming modules without claiming they
                are operational.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {aiStatus.tools.map((tool) => (
              <div
                key={tool.key}
                className="rounded-xl border border-slate-200/80 bg-white p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{tool.name}</span>
                  <Badge
                    variant={tool.status === "active" ? "success" : "neutral"}
                    className="text-[10px]"
                  >
                    {tool.status === "active" ? "Active" : "Planned"}
                  </Badge>
                </div>
                <p className="mt-1 text-slate-500">{tool.description}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {aiStatus && !aiStatus.configured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">LLM provider API key is not configured</p>
            <p className="text-amber-800">
              Set <code className="font-mono">GEMINI_API_KEY</code> (or{" "}
              <code className="font-mono">OPENAI_API_KEY</code> /{" "}
              <code className="font-mono">ANTHROPIC_API_KEY</code> with{" "}
              <code className="font-mono">AI_PROVIDER</code>) in{" "}
              <code className="font-mono">backend/.env</code> to enable live AI
              responses.
            </p>
          </div>
        </div>
      )}

      {activeTab === "reply" ? (
        <ReplyGeneratorPanel
          accessToken={token}
          clients={clients}
          projects={projects}
        />
      ) : (
        <div className="grid min-h-[640px] grid-cols-1 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:grid-cols-12">
          {/* Conversation Sidebar */}
          <aside
            className={`${
              mobileSidebarOpen ? "flex" : "hidden"
            } flex-col border-b border-slate-200 bg-slate-50/70 lg:col-span-4 lg:flex lg:border-b-0 lg:border-r xl:col-span-3`}
          >
            <div className="border-b border-slate-200/80 p-3.5">
              <Button
                type="button"
                className="w-full"
                size="sm"
                onClick={() => void handleNewConversation()}
              >
                <MessageSquarePlus className="h-4 w-4" />
                New Conversation
              </Button>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto p-2.5">
              {loadingSidebar ? (
                <div className="flex items-center justify-center py-10 text-xs text-slate-500">
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  Loading history...
                </div>
              ) : conversations.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-500">
                  No conversations yet. Click{" "}
                  <span className="font-semibold text-slate-700">
                    New Conversation
                  </span>{" "}
                  or send a message to begin.
                </div>
              ) : (
                conversations.map((conv) => {
                  const isActive = activeConv?.id === conv.id;
                  return (
                    <div
                      key={conv.id}
                      className={`group flex items-start justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? "bg-indigo-50 text-indigo-900 ring-1 ring-indigo-200"
                          : "hover:bg-white"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void handleSelectConversation(conv.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-semibold">
                          {conv.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                          <span>{conv.message_count} msgs</span>
                          {conv.client_name && (
                            <span className="truncate rounded bg-slate-200/70 px-1.5 py-0.5 text-slate-700">
                              {conv.client_name}
                            </span>
                          )}
                          <span>
                            •{" "}
                            {formatDateShort(
                              conv.last_message_at ?? conv.updated_at
                            )}
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteConversation(conv.id)}
                        aria-label={`Delete ${conv.title}`}
                        className="rounded p-1 text-slate-400 opacity-0 transition-opacity hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* Chat Thread & Composer */}
          <div className="flex flex-col lg:col-span-8 xl:col-span-9">
            {/* Chat Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setMobileSidebarOpen((prev) => !prev)}
                  aria-label="Toggle conversations"
                  className="h-8 w-8 lg:hidden"
                >
                  <PanelLeft className="h-4 w-4" />
                </Button>
                <div>
                  <p className="font-display text-sm font-semibold text-slate-900">
                    {activeConv?.title ?? "New Workspace Conversation"}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Grounded in your Profile, Clients, and Projects
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleRegenerate()}
                  disabled={!activeConv || !hasUserMessages || regenerating || sending}
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${regenerating ? "animate-spin" : ""}`}
                  />
                  Regenerate
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleClearConversation()}
                  disabled={!activeConv || messages.length === 0}
                >
                  <Eraser className="h-3.5 w-3.5" />
                  Clear
                </Button>
              </div>
            </div>

            {/* Context Binding Strip */}
            <div className="grid grid-cols-1 gap-2.5 border-b border-slate-100 bg-slate-50/50 px-4 py-2.5 sm:grid-cols-2 sm:px-6">
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <select
                  aria-label="Client context"
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Auto-detect Client from prompt</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      Client: {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <FolderKanban className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <select
                  aria-label="Project context"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Auto-detect Project from prompt</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      Project: {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
              {loadingThread ? (
                <div className="flex h-full items-center justify-center py-12 text-xs text-slate-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
                  Loading conversation messages...
                </div>
              ) : messages.length === 0 ? (
                <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-10 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                    Ask your Central AI Remote Work Companion
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500 sm:text-sm">
                    Ask about client communications, project deadlines, status
                    updates, or follow-up drafts. The agent retrieves verified
                    client, project, and profile records without inventing facts.
                  </p>
                  <div className="mt-6 flex w-full flex-col gap-2">
                    {SUGGESTED_PROMPTS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setPromptInput(suggestion)}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.sender_role === "user";
                  const ctxUsed = msg.metadata_json?.context_used;
                  const missingInfo = ctxUsed?.missing_information ?? [];

                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-3 sm:max-w-[78%] ${
                          isUser
                            ? "bg-indigo-600 text-white"
                            : "border border-slate-200/90 bg-slate-50/70 text-slate-900"
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap text-sm leading-relaxed">
                            {msg.content}
                          </p>
                        ) : (
                          <div className="space-y-3">
                            <FormattedAiContent content={msg.content} />

                            {(ctxUsed?.client_name || ctxUsed?.project_title) && (
                              <div className="flex flex-wrap gap-1.5 border-t border-slate-200/70 pt-2">
                                {ctxUsed.client_name && (
                                  <Badge variant="default" className="text-[10px]">
                                    Client: {ctxUsed.client_name}
                                  </Badge>
                                )}
                                {ctxUsed.project_title && (
                                  <Badge variant="neutral" className="text-[10px]">
                                    Project: {ctxUsed.project_title}
                                  </Badge>
                                )}
                              </div>
                            )}

                            {missingInfo.length > 0 && (
                              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                                <p className="font-semibold">Missing Context Noted:</p>
                                <ul className="mt-1 list-disc pl-4">
                                  {missingInfo.map((m, idx) => (
                                    <li key={idx}>{m}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                              <span>
                                {msg.model_name ?? msg.metadata_json?.model ?? "AI"}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopyMessage(msg)}
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-900"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-600" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {(sending || regenerating) && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                    <span>
                      {regenerating
                        ? "Regenerating AI response..."
                        : "Analyzing workspace context and generating response..."}
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Error Banner */}
            {error && (
              <div className="mx-4 mb-3 flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 sm:mx-6">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="font-semibold hover:underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Message Input */}
            <form
              onSubmit={handleFormSubmit}
              className="border-t border-slate-200/80 bg-white p-3.5 sm:px-6 sm:py-4"
            >
              <div className="flex items-end gap-2.5">
                <textarea
                  rows={2}
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder="Ask about a client, project deadline, or draft an update... (Enter to send, Shift+Enter for new line)"
                  disabled={sending || regenerating}
                  className="flex max-h-36 min-h-[48px] flex-1 resize-y rounded-xl border border-input bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <Button
                  type="submit"
                  size="lg"
                  disabled={sending || regenerating || !promptInput.trim()}
                  className="h-12 px-5"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">Send</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
