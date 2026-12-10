"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardView } from "@/components/DashboardView";
import { fetchDashboardSummary, logoutUser } from "@/lib/auth-client";
import type { DashboardSummary } from "@/types/auth";

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const loadData = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError("");

    const result = await fetchDashboardSummary(controller.signal);
    if (controller.signal.aborted) {
      return;
    }

    if (result.unauthenticated) {
      router.replace("/login");
      return;
    }

    if (!result.ok || !result.data) {
      setError(result.error || "Unable to load dashboard data.");
      setLoading(false);
      return;
    }

    setData(result.data);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadData();
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [loadData]);

  async function handleLogout() {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    await logoutUser();
    router.replace("/login");
    router.refresh();
  }

  return (
    <DashboardView
      data={data}
      loading={loading}
      error={error}
      onRetry={loadData}
      onLogout={handleLogout}
    />
  );
}
