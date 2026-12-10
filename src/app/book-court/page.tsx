"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookCourtForm } from "@/components/BookCourtForm";
import { logoutUser } from "@/lib/auth-client";
import type { CourtBookingItem } from "@/types/auth";

export default function BookCourtPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/session", { credentials: "include", signal: controller.signal })
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          router.replace("/login");
          return;
        }
        setCheckingSession(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCheckingSession(false);
        }
      });
    return () => controller.abort();
  }, [router]);

  async function handleBook(payload: {
    court: string;
    date: string;
    time: string;
  }): Promise<{ ok: boolean; booking?: CourtBookingItem; error?: string }> {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    if (res.status === 401 || res.status === 403) {
      router.replace("/login");
      return { ok: false, error: "Session expired. Please sign in again." };
    }

    const data = (await res.json().catch(() => ({}))) as {
      booking?: CourtBookingItem;
      error?: string;
    };

    if (!res.ok) {
      return { ok: false, error: data.error || "Unable to book this slot." };
    }

    return { ok: true, booking: data.booking };
  }

  async function handleLogout() {
    await logoutUser();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="dash-body">
      <header className="dash-header">
        <div className="dash-header-inner">
          <div className="dash-brand">
            <span>CourtSide Badminton</span>
          </div>
          <nav className="dash-nav" aria-label="Booking navigation">
            <Link href="/dashboard" className="btn-secondary dash-btn">
              Dashboard
            </Link>
            <button type="button" className="btn-secondary dash-btn" onClick={handleLogout}>
              Sign Out
            </button>
          </nav>
        </div>
      </header>

      <main className="dash-main" aria-live="polite" aria-busy={checkingSession}>
        <div className="dash-intro">
          <h1>Book a Court</h1>
          <p>Reserve an indoor badminton court for singles, doubles, or ladder matches.</p>
        </div>

        {checkingSession ? (
          <section className="dash-state-card" role="status" aria-label="Checking session">
            <p>Verifying your session...</p>
          </section>
        ) : (
          <BookCourtForm onBook={handleBook} />
        )}
      </main>
    </div>
  );
}
