"use client";

import React from "react";
import Link from "next/link";
import type { DashboardSummary } from "@/types/auth";

interface DashboardViewProps {
  data: DashboardSummary | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  onLogout: () => Promise<void>;
}

export function DashboardView({ data, loading, error, onRetry, onLogout }: DashboardViewProps) {
  return (
    <div className="dash-body">
      <header className="dash-header">
        <div className="dash-header-inner">
          <div className="dash-brand">
            <span>CourtSide Badminton</span>
          </div>
          <nav className="dash-nav" aria-label="Dashboard navigation">
            {data ? (
              <span className="user-pill">
                <span>{data.user.name}</span>
                <span className="tier-tag">{data.user.tier}</span>
              </span>
            ) : null}
            <Link href="/book-court" className="btn-secondary dash-btn">
              Book a Court
            </Link>
            <Link href="/users" className="btn-secondary dash-btn">
              Users
            </Link>
            <button type="button" className="btn-secondary dash-btn" onClick={onRetry} disabled={loading}>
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
          <h1>Player Dashboard</h1>
          <p>Your upcoming court reservations and club ladder standing.</p>
        </div>

        {loading ? (
          <section className="dash-state-card" role="status" aria-label="Loading dashboard">
            <div className="dash-spinner" aria-hidden="true" />
            <p>Loading your court data...</p>
          </section>
        ) : error ? (
          <section className="dash-state-card dash-error-card" role="alert">
            <h2>Unable to load dashboard</h2>
            <p>{error}</p>
            <button type="button" className="btn-primary dash-retry-btn" onClick={onRetry}>
              Try Again
            </button>
          </section>
        ) : data ? (
          <div className="dash-content">
            <section className="stats-grid" aria-label="Player statistics">
              <article className="stat-card">
                <span className="stat-label">Matches Played</span>
                <strong className="stat-value">{data.stats.matchesPlayed}</strong>
              </article>
              <article className="stat-card">
                <span className="stat-label">Win Rate</span>
                <strong className="stat-value">{data.stats.winRate}</strong>
              </article>
              <article className="stat-card">
                <span className="stat-label">Ladder Rank</span>
                <strong className="stat-value">{data.stats.ladderRank}</strong>
              </article>
              <article className="stat-card">
                <span className="stat-label">Upcoming Bookings</span>
                <strong className="stat-value">{data.stats.upcomingCount}</strong>
              </article>
            </section>

            <section className="dash-panel" aria-label="Upcoming court bookings">
              <header className="panel-header">
                <h2>Upcoming Court Bookings</h2>
              </header>
              {data.bookings.length === 0 ? (
                <p className="empty-state">No upcoming court bookings scheduled.</p>
              ) : (
                <ul className="dash-list">
                  {data.bookings.map((booking) => (
                    <li key={booking.id} className="dash-list-item">
                      <div>
                        <span className="dash-item-title">{booking.court}</span>
                        <span className="dash-item-meta">
                          {[booking.date, booking.time].filter(Boolean).join(" • ")}
                        </span>
                      </div>
                      <span className="dash-status-badge">{booking.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : null}
      </main>
    </div>
  );
}
