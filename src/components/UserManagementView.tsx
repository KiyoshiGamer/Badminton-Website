"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { UserProfile } from "@/types/auth";

const TIERS = ["Member", "Silver", "Gold", "Pro"];

interface UserManagementViewProps {
  users: UserProfile[];
  currentUserId: string;
  loading: boolean;
  error: string;
  onRefresh: () => void;
  onUpdateUser: (payload: {
    id: string;
    name: string;
    tier: string;
    ladderRank: number | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  onDeleteUser: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onLogout: () => Promise<void>;
}

export function UserManagementView({
  users,
  currentUserId,
  loading,
  error,
  onRefresh,
  onUpdateUser,
  onDeleteUser,
  onLogout,
}: UserManagementViewProps) {
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, { tier: string; ladderRank: string }>>({});
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.tier.toLowerCase().includes(q)
    );
  }, [users, query]);

  function getDraft(user: UserProfile) {
    return (
      drafts[user.id] ?? {
        tier: user.tier,
        ladderRank: user.ladderRank != null ? String(user.ladderRank) : "",
      }
    );
  }

  function updateDraft(user: UserProfile, patch: Partial<{ tier: string; ladderRank: string }>) {
    const current = getDraft(user);
    setDrafts((prev) => ({
      ...prev,
      [user.id]: { ...current, ...patch },
    }));
  }

  async function handleSave(user: UserProfile) {
    if (busyUserId) return;
    setFeedback(null);
    const draft = getDraft(user);
    const parsedRank = draft.ladderRank.trim() === "" ? null : Number(draft.ladderRank);

    setBusyUserId(user.id);
    try {
      const res = await onUpdateUser({
        id: user.id,
        name: user.name,
        tier: draft.tier,
        ladderRank: parsedRank,
      });
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error || "Unable to update member." });
      } else {
        setFeedback({ type: "success", text: `Updated ${user.name}.` });
      }
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleDelete(user: UserProfile) {
    if (busyUserId || user.id === currentUserId) return;
    setFeedback(null);
    setBusyUserId(user.id);
    try {
      const res = await onDeleteUser(user.id);
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error || "Unable to remove member." });
      } else {
        setFeedback({ type: "success", text: `Removed ${user.name}.` });
      }
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div className="dash-body">
      <header className="dash-header">
        <div className="dash-header-inner">
          <div className="dash-brand">
            <span>CourtSide Badminton</span>
          </div>
          <nav className="dash-nav" aria-label="User management navigation">
            <Link href="/dashboard" className="btn-secondary dash-btn">
              Dashboard
            </Link>
            <Link href="/book-court" className="btn-secondary dash-btn">
              Book a Court
            </Link>
            <button type="button" className="btn-secondary dash-btn" onClick={onRefresh} disabled={loading}>
              Refresh
            </button>
            <button type="button" className="btn-secondary dash-btn" onClick={onLogout}>
              Sign Out
            </button>
          </nav>
        </div>
      </header>

      <main className="dash-main" aria-live="polite" aria-busy={loading}>
        <div className="dash-intro">
          <h1>User Management</h1>
          <p>Manage club member tiers, ladder rankings, and active accounts.</p>
        </div>

        {feedback ? (
          <div
            className={`alert ${feedback.type === "error" ? "alert--error" : "alert--success"}`}
            role={feedback.type === "error" ? "alert" : "status"}
          >
            {feedback.text}
          </div>
        ) : null}

        {loading ? (
          <section className="dash-state-card" role="status" aria-label="Loading users">
            <div className="dash-spinner" aria-hidden="true" />
            <p>Loading club members...</p>
          </section>
        ) : error ? (
          <section className="dash-state-card dash-error-card" role="alert">
            <h2>Unable to load members</h2>
            <p>{error}</p>
            <button type="button" className="btn-primary dash-retry-btn" onClick={onRefresh}>
              Try Again
            </button>
          </section>
        ) : (
          <section className="dash-panel" aria-label="Club members list">
            <div className="users-toolbar">
              <label htmlFor="userSearch" className="sr-only">
                Search members
              </label>
              <input
                id="userSearch"
                type="search"
                className="users-search"
                placeholder="Search by name, email, or tier..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <span className="users-count">{filteredUsers.length} member(s)</span>
            </div>

            {filteredUsers.length === 0 ? (
              <p className="empty-state">No club members match your search.</p>
            ) : (
              <div className="users-table-wrap">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th scope="col">Member</th>
                      <th scope="col">Tier</th>
                      <th scope="col">Ladder Rank</th>
                      <th scope="col">Matches</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => {
                      const draft = getDraft(user);
                      const isBusy = busyUserId === user.id;
                      const isSelf = user.id === currentUserId;
                      return (
                        <tr key={user.id}>
                          <td>
                            <span className="dash-item-title">
                              {user.name} {isSelf ? "(You)" : ""}
                            </span>
                            <span className="dash-item-meta">{user.email}</span>
                          </td>
                          <td>
                            <select
                              aria-label={`Tier for ${user.name}`}
                              value={draft.tier}
                              onChange={(e) => updateDraft(user, { tier: e.target.value })}
                              className="users-select"
                              disabled={isBusy}
                            >
                              {TIERS.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input
                              type="number"
                              min={1}
                              aria-label={`Ladder rank for ${user.name}`}
                              value={draft.ladderRank}
                              onChange={(e) => updateDraft(user, { ladderRank: e.target.value })}
                              className="users-rank-input"
                              placeholder="—"
                              disabled={isBusy}
                            />
                          </td>
                          <td>{user.matchesPlayed}</td>
                          <td className="users-actions">
                            <button
                              type="button"
                              className="btn-secondary dash-btn"
                              onClick={() => handleSave(user)}
                              disabled={isBusy}
                            >
                              {isBusy ? "Saving..." : "Save"}
                            </button>
                            <button
                              type="button"
                              className="btn-secondary dash-btn btn-danger-outline"
                              onClick={() => handleDelete(user)}
                              disabled={isBusy || isSelf}
                              title={isSelf ? "You cannot remove your own account" : `Remove ${user.name}`}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
