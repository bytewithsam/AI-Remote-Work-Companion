"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { fetchHealthStatus } from "@/lib/api";
import type { HealthResponse } from "@/types/api";

export function BackendStatusPill() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHealthStatus();
      setHealth(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Backend unreachable");
      setHealth(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHealth();
  }, []);

  if (loading) {
    return (
      <Badge variant="neutral" className="gap-1.5">
        <RefreshCw className="h-3 w-3 animate-spin" />
        Checking API...
      </Badge>
    );
  }

  if (error || !health) {
    return (
      <button
        type="button"
        onClick={() => void loadHealth()}
        title={error ?? "Retry FastAPI health check"}
        className="inline-flex items-center"
      >
        <Badge variant="danger" className="cursor-pointer gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          API Offline
        </Badge>
      </button>
    );
  }

  const dbConnected = health.database.status === "connected";

  return (
    <button
      type="button"
      onClick={() => void loadHealth()}
      title={`FastAPI ${health.version} (${health.environment}) • DB: ${health.database.detail}`}
      className="inline-flex items-center"
    >
      <Badge
        variant={dbConnected ? "success" : "default"}
        className="cursor-pointer gap-1.5"
      >
        <span
          className={
            dbConnected
              ? "h-1.5 w-1.5 rounded-full bg-emerald-500"
              : "h-1.5 w-1.5 rounded-full bg-indigo-500"
          }
        />
        API Connected
        <span className="hidden text-[11px] opacity-75 sm:inline">
          • DB: {health.database.status.replace("_", " ")}
        </span>
      </Badge>
    </button>
  );
}
