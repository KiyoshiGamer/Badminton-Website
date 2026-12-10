"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AuthForm, type AuthFormValues } from "@/components/AuthForm";
import { authenticateUser, getSafeRedirectPath } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();

  async function handleAuthenticate(values: AuthFormValues) {
    const result = await authenticateUser(values);
    if (result.ok) {
      router.push(getSafeRedirectPath(result.redirectUrl));
      router.refresh();
    }
    return result;
  }

  return (
    <main className="auth-layout">
      <section className="brand-panel" aria-label="Club overview">
        <div className="brand-content">
          <div className="brand-badge">
            <span>CourtSide Badminton</span>
          </div>
          <h1>Step onto the court, ready to play.</h1>
          <p>
            Book courts in seconds, track your match stats, and join weekly club ladders with players at your level.
          </p>
        </div>
      </section>

      <section className="form-panel" aria-label="Authentication form">
        <AuthForm onAuthenticate={handleAuthenticate} />
      </section>
    </main>
  );
}
