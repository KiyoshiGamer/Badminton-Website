"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { CourtBookingItem } from "@/types/auth";

const COURTS = [
  { id: "Court 1", label: "Court 1 — Pro BWF Mat" },
  { id: "Court 2", label: "Court 2 — Pro BWF Mat" },
  { id: "Court 3", label: "Court 3 — Hardwood" },
  { id: "Court 4", label: "Court 4 — Hardwood" },
  { id: "Court 5", label: "Court 5 — Practice" },
  { id: "Court 6", label: "Court 6 — Practice" },
];

const TIME_SLOTS = [
  "06:00", "07:00", "08:00", "09:00", "10:00", "11:00",
  "12:00", "13:00", "14:00", "15:00", "16:00", "17:00",
  "18:00", "19:00", "20:00", "21:00", "22:00",
];

interface BookCourtFormProps {
  onBook: (payload: {
    court: string;
    date: string;
    time: string;
  }) => Promise<{ ok: boolean; booking?: CourtBookingItem; error?: string }>;
}

export function BookCourtForm({ onBook }: BookCourtFormProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [court, setCourt] = useState("Court 1");
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("18:00");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<CourtBookingItem | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError("");
    setConfirmed(null);

    if (!court || !date || !time) {
      setError("Please select a court, date, and time slot.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onBook({ court, date, time });
      if (!result.ok) {
        setError(result.error || "Unable to complete booking.");
        return;
      }
      if (result.booking) {
        setConfirmed(result.booking);
      }
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="dash-panel booking-card" aria-label="Book a badminton court">
      <header className="panel-header">
        <h2>Reserve a Court</h2>
        <p className="booking-subtitle">Choose your preferred court, date, and 1-hour time slot.</p>
      </header>

      {error ? (
        <div className="alert alert--error" role="alert" aria-live="polite">
          {error}
        </div>
      ) : null}

      {confirmed ? (
        <div className="alert alert--success" role="status" aria-live="polite">
          Booked <strong>{confirmed.court}</strong> on {confirmed.date} at {confirmed.time}.{" "}
          <Link href="/dashboard" className="text-link">
            View on Dashboard
          </Link>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
        <div className="booking-fields">
          <div className="field-group">
            <label htmlFor="courtSelect">Court</label>
            <select
              id="courtSelect"
              name="court"
              value={court}
              onChange={(e) => setCourt(e.target.value)}
              className="booking-select"
            >
              {COURTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="bookingDate">Date</label>
            <input
              id="bookingDate"
              name="date"
              type="date"
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="field-group">
          <span className="slot-group-label" id="timeSlotLabel">
            Time Slot
          </span>
          <div className="slot-grid" role="group" aria-labelledby="timeSlotLabel">
            {TIME_SLOTS.map((slot) => {
              const selected = time === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  className={`slot-btn${selected ? " slot-btn--selected" : ""}`}
                  aria-pressed={selected}
                  onClick={() => setTime(slot)}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? "Booking court..." : `Confirm ${court} (${time})`}
        </button>
      </form>
    </section>
  );
}
