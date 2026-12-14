"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  ExternalLink,
  Globe2,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";

import { ClientFormModal } from "@/components/crm/client-form-modal";
import { ClientStatusBadge } from "@/components/crm/status-badges";
import { useAuth } from "@/components/providers/auth-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  createClient,
  deleteClient,
  fetchClients,
  updateClient,
} from "@/lib/api";
import type { ClientPayload, ClientRecord } from "@/types/api";

export default function ClientsPage() {
  const { session } = useAuth();
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [industryFilter, setIndustryFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadClients = useCallback(async () => {
    if (!session?.access_token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchClients(
        {
          search: search.trim() || undefined,
          status: statusFilter,
          industry: industryFilter,
        },
        session.access_token
      );
      setClients(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load clients.");
    } finally {
      setLoading(false);
    }
  }, [session?.access_token, search, statusFilter, industryFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadClients();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadClients]);

  const industries = useMemo(() => {
    const unique = new Set(
      clients.map((c) => c.industry).filter((v): v is string => Boolean(v))
    );
    return Array.from(unique).sort();
  }, [clients]);

  const activeCount = useMemo(
    () => clients.filter((c) => c.status === "active").length,
    [clients]
  );

  const countriesCount = useMemo(
    () => new Set(clients.map((c) => c.country).filter(Boolean)).size,
    [clients]
  );

  const handleSaveClient = async (payload: ClientPayload) => {
    if (!session?.access_token) return;
    if (editingClient) {
      await updateClient(editingClient.id, payload, session.access_token);
    } else {
      await createClient(payload, session.access_token);
    }
    await loadClients();
  };

  const handleDeleteClient = async (client: ClientRecord) => {
    if (!session?.access_token) return;
    if (!window.confirm(`Delete client "${client.name}"? Linked projects will be unassigned.`)) {
      return;
    }
    setDeletingId(client.id);
    setError(null);
    try {
      await deleteClient(client.id, session.access_token);
      await loadClients();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete client.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
            Client Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Organize international client contacts, communication preferences,
            notes, and linked projects.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditingClient(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Client
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Matching Clients"
          value={clients.length}
          helperText="Filtered client directory count"
          icon={Users}
          accentClassName="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          title="Active Clients"
          value={activeCount}
          helperText="Clients currently in active engagement"
          icon={Building2}
          accentClassName="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          title="Countries Represented"
          value={countriesCount}
          helperText="Across your international client base"
          icon={Globe2}
          accentClassName="bg-sky-50 text-sky-600"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filters */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by client name, company, email, country, or industry..."
              className="pl-9"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="onboarding">Onboarding</option>
              <option value="paused">Paused</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Filter by industry"
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All Industries</option>
              {industries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Client Directory */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Clients Directory</CardTitle>
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading...
            </span>
          )}
        </CardHeader>
        <CardContent>
          {!loading && clients.length === 0 ? (
            <EmptyState
              icon={Users}
              title={
                search || statusFilter !== "all" || industryFilter !== "all"
                  ? "No clients match your filters"
                  : "No clients added yet"
              }
              description={
                search || statusFilter !== "all" || industryFilter !== "all"
                  ? "Try clearing your search or status filter to view all saved clients."
                  : "Add your first international client to start tracking projects, communication preferences, notes, and activity."
              }
              actionLabel="Back to Dashboard"
              actionHref="/dashboard"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Client</th>
                    <th className="py-3 pr-4">Contact</th>
                    <th className="py-3 pr-4">Region & Language</th>
                    <th className="py-3 pr-4">Industry</th>
                    <th className="py-3 pr-4">Projects</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clients.map((client) => (
                    <tr
                      key={client.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3.5 pr-4">
                        <Link
                          href={`/dashboard/clients/${client.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {client.name}
                        </Link>
                        {client.company && (
                          <p className="text-xs text-slate-500">
                            {client.company}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600">
                        {client.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            <span>{client.email}</span>
                          </div>
                        )}
                        {client.phone && (
                          <div className="mt-1 flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            <span>{client.phone}</span>
                          </div>
                        )}
                        {!client.email && !client.phone && "—"}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600">
                        <p>{client.country || "—"}</p>
                        <p className="text-slate-400">
                          {client.preferred_language.toUpperCase()} •{" "}
                          {client.timezone}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600">
                        {client.industry || "—"}
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant="neutral">{client.project_count}</Badge>
                      </td>
                      <td className="py-3.5 pr-4">
                        <ClientStatusBadge status={client.status} />
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            title="Open Client Profile"
                          >
                            <Link href={`/dashboard/clients/${client.id}`}>
                              <ExternalLink className="h-3.5 w-3.5" />
                              Profile
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${client.name}`}
                            onClick={() => {
                              setEditingClient(client);
                              setModalOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${client.name}`}
                            disabled={deletingId === client.id}
                            onClick={() => void handleDeleteClient(client)}
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            {deletingId === client.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <ClientFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveClient}
        initialClient={editingClient}
      />
    </div>
  );
}
