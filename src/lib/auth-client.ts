import type { AuthResponse, DashboardSummary } from "@/types/auth";
import type { AuthFormValues } from "@/components/AuthForm";

const REQUEST_TIMEOUT_MS = 10000;

export function getSafeRedirectPath(redirectUrl?: string): string {
  if (typeof redirectUrl === "string" && redirectUrl.startsWith("/") && !redirectUrl.startsWith("//")) {
    return redirectUrl;
  }
  return "/dashboard";
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit & { signal?: AbortSignal }
): Promise<Response> {
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (init.signal) {
    if (init.signal.aborted) {
      controller.abort();
    } else {
      init.signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      credentials: "include",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
    if (init.signal) {
      init.signal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export async function authenticateUser(
  values: AuthFormValues
): Promise<{ ok: boolean; redirectUrl?: string; error?: string }> {
  const endpoint = values.mode === "register" ? "/api/auth/register" : "/api/auth/login";
  const payload =
    values.mode === "register"
      ? { name: values.name, email: values.email, password: values.password }
      : { email: values.email, password: values.password, rememberMe: values.rememberMe };

  try {
    const response = await fetchWithTimeout(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await response.json().catch(() => ({}))) as Partial<AuthResponse> & {
      error?: string;
    };

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        return { ok: false, error: "Invalid email or password." };
      }
      if (response.status === 409) {
        return { ok: false, error: "An account with this email already exists." };
      }
      if (response.status === 429) {
        return { ok: false, error: "Too many attempts. Please wait a moment and try again." };
      }
      return {
        ok: false,
        error: typeof data.error === "string" ? data.error : "Unable to sign in right now.",
      };
    }

    return {
      ok: true,
      redirectUrl: getSafeRedirectPath(data.redirectUrl),
    };
  } catch {
    return {
      ok: false,
      error: "Unable to reach the server. Please check your connection and try again.",
    };
  }
}

export async function fetchDashboardSummary(
  signal?: AbortSignal
): Promise<{ ok: boolean; unauthenticated?: boolean; data?: DashboardSummary; error?: string }> {
  try {
    const response = await fetchWithTimeout("/api/dashboard", {
      method: "GET",
      headers: { Accept: "application/json" },
      signal,
    });

    if (response.status === 401 || response.status === 403) {
      return { ok: false, unauthenticated: true };
    }

    if (!response.ok) {
      return { ok: false, error: "Unable to load dashboard data. Please try again." };
    }

    const data = (await response.json()) as DashboardSummary;
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Unable to reach the server. Please check your connection and try again." };
  }
}

export async function logoutUser(): Promise<void> {
  await fetchWithTimeout("/api/auth/logout", { method: "POST" }).catch(() => {});
}
