"use client";

import { useEffect, useState } from "react";
import { Database, RefreshCw, Server, Settings as SettingsIcon } from "lucide-react";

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
import { fetchHealthStatus, getApiBaseUrl } from "@/lib/api";
import type { HealthResponse } from "@/types/api";

export default function SettingsPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkBackend = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchHealthStatus();
      setHealth(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reach FastAPI.");
      setHealth(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void checkBackend();
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <SettingsIcon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
              Settings & System Status
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Inspect backend API communication, Supabase PostgreSQL status, and
              workspace defaults.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void checkBackend()}
          disabled={loading}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Verify Connection
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-indigo-600" />
                <CardTitle>FastAPI Backend</CardTitle>
              </div>
              <Badge variant={health ? "success" : "danger"}>
                {health ? "Reachable" : "Offline"}
              </Badge>
            </div>
            <CardDescription>
              Live REST connectivity check to{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">
                {getApiBaseUrl()}/api/v1/health
              </code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {health ? (
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Service</dt>
                  <dd className="font-medium text-slate-900">{health.service}</dd>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Version</dt>
                  <dd className="font-mono text-slate-900">{health.version}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Environment</dt>
                  <dd className="font-medium text-slate-900">
                    {health.environment}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-xs text-slate-500">
                {error ?? "Checking FastAPI backend health..."}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-indigo-600" />
                <CardTitle>PostgreSQL (Supabase)</CardTitle>
              </div>
              <Badge
                variant={
                  health?.database.status === "connected"
                    ? "success"
                    : "neutral"
                }
              >
                {health?.database.status.replace("_", " ") ?? "unknown"}
              </Badge>
            </div>
            <CardDescription>
              Single PostgreSQL database configured through environment
              variables.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-slate-600">
            {health?.database.detail ??
              "Start the FastAPI backend to inspect database configuration status."}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Profile Defaults</CardTitle>
          <CardDescription>
            Profile persistence will be wired once authentication and user
            endpoints are connected.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="settings-workspace">Workspace Name</Label>
            <Input
              id="settings-workspace"
              defaultValue="AI Remote Work Companion"
              disabled
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-timezone">Default Timezone</Label>
            <Input id="settings-timezone" defaultValue="UTC" disabled />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
