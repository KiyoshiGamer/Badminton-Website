"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UserManagementView } from "@/components/UserManagementView";
import { logoutUser } from "@/lib/auth-client";
import type { UserProfile } from "@/types/auth";

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const loadUsers = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/users", {
        method: "GET",
        headers: { Accept: "application/json" },
        credentials: "include",
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      if (res.status === 401 || res.status === 403) {
        router.replace("/login");
        return;
      }

      if (!res.ok) {
        setError("Unable to load club members. Please try again.");
        setLoading(false);
        return;
      }

      const data = (await res.json()) as { currentUserId: string; users: UserProfile[] };
      setCurrentUserId(data.currentUserId || "");
      setUsers(Array.isArray(data.users) ? data.users : []);
      setLoading(false);
    } catch {
      if (!controller.signal.aborted) {
        setError("Unable to reach the server. Please check your connection.");
        setLoading(false);
      }
    }
  }, [router]);

  useEffect(() => {
    loadUsers();
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [loadUsers]);

  async function handleUpdateUser(payload: {
    id: string;
    name: string;
    tier: string;
    ladderRank: number | null;
  }): Promise<{ ok: boolean; error?: string }> {
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    if (res.status === 401 || res.status === 403) {
      router.replace("/login");
      return { ok: false, error: "Session expired. Please sign in again." };
    }

    const data = (await res.json().catch(() => ({}))) as {
      user?: UserProfile;
      error?: string;
    };

    if (!res.ok || !data.user) {
      return { ok: false, error: data.error || "Unable to update member." };
    }

    setUsers((prev) => prev.map((u) => (u.id === data.user!.id ? data.user! : u)));
    return { ok: true };
  }

  async function handleDeleteUser(id: string): Promise<{ ok: boolean; error?: string }> {
    const res = await fetch("/api/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id }),
    });

    if (res.status === 401 || res.status === 403) {
      router.replace("/login");
      return { ok: false, error: "Session expired. Please sign in again." };
    }

    const data = (await res.json().catch(() => ({}))) as { deletedId?: string; error?: string };
    if (!res.ok) {
      return { ok: false, error: data.error || "Unable to remove member." };
    }

    setUsers((prev) => prev.filter((u) => u.id !== id));
    return { ok: true };
  }

  async function handleLogout() {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    await logoutUser();
    router.replace("/login");
    router.refresh();
  }

  return (
    <UserManagementView
      users={users}
      currentUserId={currentUserId}
      loading={loading}
      error={error}
      onRefresh={loadUsers}
      onUpdateUser={handleUpdateUser}
      onDeleteUser={handleDeleteUser}
      onLogout={handleLogout}
    />
  );
}
