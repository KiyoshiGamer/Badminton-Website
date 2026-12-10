"use client";

import React, { useState } from "react";

export type AuthMode = "login" | "register";

export interface AuthFormValues {
  mode: AuthMode;
  name: string;
  email: string;
  password: string;
  rememberMe: boolean;
}

interface AuthFormProps {
  initialMode?: AuthMode;
  onAuthenticate: (values: AuthFormValues) => Promise<{ ok: boolean; error?: string }>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthForm({ initialMode = "login", onAuthenticate }: AuthFormProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formAlert, setFormAlert] = useState("");

  function validate(): boolean {
    let valid = true;
    if (mode === "register" && !name.trim()) {
      setNameError("Full name is required.");
      valid = false;
    } else {
      setNameError("");
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Email address is required.");
      valid = false;
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError("Enter a valid email address.");
      valid = false;
    } else {
      setEmailError("");
    }

    if (!password.trim()) {
      setPasswordError("Password is required.");
      valid = false;
    } else if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      valid = false;
    } else {
      setPasswordError("");
    }

    return valid;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setFormAlert("");

    if (!validate()) {
      setFormAlert("Please fix the highlighted fields before continuing.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onAuthenticate({
        mode,
        name: name.trim(),
        email: email.trim(),
        password,
        rememberMe,
      });
      if (!result.ok) {
        setFormAlert(result.error || "Authentication failed. Please try again.");
      }
    } catch {
      setFormAlert("Unable to reach the server. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function toggleMode() {
    setMode((prev) => (prev === "login" ? "register" : "login"));
    setFormAlert("");
    setNameError("");
    setEmailError("");
    setPasswordError("");
  }

  return (
    <div className="login-card">
      <header className="card-header">
        <h2>{mode === "login" ? "Welcome back" : "Join CourtSide"}</h2>
        <p>
          {mode === "login"
            ? "Sign in to manage your court bookings and club profile."
            : "Create your club account to book courts and join ladders."}
        </p>
      </header>

      {formAlert ? (
        <div className="alert alert--error" role="alert" aria-live="polite">
          {formAlert}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
        {mode === "register" ? (
          <div className="field-group">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Alex Chen"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "nameError" : undefined}
              className={nameError ? "invalid" : undefined}
              required
            />
            <span className="field-error" id="nameError" aria-live="polite">
              {nameError}
            </span>
          </div>
        ) : null}

        <div className="field-group">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="player@courtside.club"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "emailError" : undefined}
            className={emailError ? "invalid" : undefined}
            required
          />
          <span className="field-error" id="emailError" aria-live="polite">
            {emailError}
          </span>
        </div>

        <div className="field-group">
          <label htmlFor="password">Password</label>
          <div className="password-wrap">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? "passwordError" : undefined}
              className={passwordError ? "invalid" : undefined}
              minLength={6}
              required
            />
            <button
              type="button"
              className="toggle-password"
              aria-controls="password"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <span className="field-error" id="passwordError" aria-live="polite">
            {passwordError}
          </span>
        </div>

        {mode === "login" ? (
          <div className="form-options">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Keep me signed in</span>
            </label>
          </div>
        ) : null}

        <button
          type="submit"
          className="btn-primary"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting
            ? mode === "login"
              ? "Signing in..."
              : "Creating account..."
            : mode === "login"
              ? "Sign In"
              : "Create Account"}
        </button>
      </form>

      <p className="card-footer">
        {mode === "login" ? "New to CourtSide? " : "Already have an account? "}
        <button type="button" className="text-link" onClick={toggleMode}>
          {mode === "login" ? "Create club account" : "Sign in instead"}
        </button>
      </p>
    </div>
  );
}
