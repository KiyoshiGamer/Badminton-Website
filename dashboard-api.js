(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.DashboardAPI = api;
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  const SESSION_ENDPOINT = "/api/auth/session";
  const DASHBOARD_ENDPOINT = "/api/dashboard";
  const LOGOUT_ENDPOINT = "/api/auth/logout";
  const LOGIN_PAGE = "login.html";
  const REQUEST_TIMEOUT_MS = 10000;

  /**
   * Maps HTTP statuses and fetch failures to safe, user-facing messages.
   */
  function normalizeApiError(status, err) {
    if (err && err.name === "AbortError") {
      return {
        code: "ABORTED",
        unauthenticated: false,
        retryable: true,
        message: "Request timed out or was cancelled. Please try again.",
      };
    }
    if (status === 401 || status === 403) {
      return {
        code: "UNAUTHENTICATED",
        unauthenticated: true,
        retryable: false,
        message: "Your session has expired. Please sign in again.",
      };
    }
    if (status === 429) {
      return {
        code: "RATE_LIMITED",
        unauthenticated: false,
        retryable: true,
        message: "Too many requests. Please wait a moment and try again.",
      };
    }
    if (typeof status === "number" && status >= 500) {
      return {
        code: "SERVER_ERROR",
        unauthenticated: false,
        retryable: true,
        message: "Service is temporarily unavailable. Please try again.",
      };
    }
    if (typeof status === "number" && status >= 400) {
      return {
        code: "CLIENT_ERROR",
        unauthenticated: false,
        retryable: false,
        message: "Unable to complete the request. Please try again.",
      };
    }
    return {
      code: "NETWORK_ERROR",
      unauthenticated: false,
      retryable: true,
      message: "Unable to reach the server. Please check your connection and try again.",
    };
  }

  function redirectToLogin(locationObj) {
    const loc =
      locationObj ||
      (typeof window !== "undefined" && window.location ? window.location : null);
    if (loc && typeof loc.assign === "function") {
      loc.assign(LOGIN_PAGE);
    }
  }

  function normalizeDashboardData(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const userSrc = src.user && typeof src.user === "object" ? src.user : {};
    const statsSrc = src.stats && typeof src.stats === "object" ? src.stats : {};
    const bookings = Array.isArray(src.bookings) ? src.bookings : [];
    const activities = Array.isArray(src.activities) ? src.activities : [];

    return {
      user: {
        name: typeof userSrc.name === "string" && userSrc.name.trim() ? userSrc.name.trim() : "Club Member",
        email: typeof userSrc.email === "string" ? userSrc.email.trim() : "",
        tier: typeof userSrc.tier === "string" && userSrc.tier.trim() ? userSrc.tier.trim() : "Member",
      },
      stats: {
        matchesPlayed: Number.isFinite(statsSrc.matchesPlayed) ? statsSrc.matchesPlayed : 0,
        winRate: typeof statsSrc.winRate === "string" ? statsSrc.winRate : "0%",
        ladderRank: statsSrc.ladderRank != null ? String(statsSrc.ladderRank) : "—",
        upcomingCount: Number.isFinite(statsSrc.upcomingCount) ? statsSrc.upcomingCount : bookings.length,
      },
      bookings: bookings.map((item, idx) => ({
        id: item && item.id != null ? String(item.id) : `booking-${idx}`,
        court: item && typeof item.court === "string" ? item.court : "Court",
        date: item && typeof item.date === "string" ? item.date : "",
        time: item && typeof item.time === "string" ? item.time : "",
        status: item && typeof item.status === "string" ? item.status : "Confirmed",
      })),
      activities: activities.map((item, idx) => ({
        id: item && item.id != null ? String(item.id) : `activity-${idx}`,
        title: item && typeof item.title === "string" ? item.title : "Club Activity",
        detail: item && typeof item.detail === "string" ? item.detail : "",
        date: item && typeof item.date === "string" ? item.date : "",
      })),
    };
  }

  async function requestJson(url, options) {
    const opts = options || {};
    const fetchFn = opts.fetchFn || (typeof fetch === "function" ? fetch : null);
    if (!fetchFn) {
      return { ok: false, error: normalizeApiError(null, null) };
    }

    const timeoutMs = Number.isFinite(opts.timeoutMs) ? opts.timeoutMs : REQUEST_TIMEOUT_MS;
    const controller = new AbortController();
    let timedOut = false;

    const onExternalAbort = () => controller.abort();
    if (opts.signal) {
      if (opts.signal.aborted) {
        return { ok: false, aborted: true, error: normalizeApiError(null, { name: "AbortError" }) };
      }
      opts.signal.addEventListener("abort", onExternalAbort, { once: true });
    }

    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      const response = await fetchFn(url, {
        method: opts.method || "GET",
        headers: { Accept: "application/json", ...(opts.headers || {}) },
        credentials: "include",
        signal: controller.signal,
        body: opts.body,
      });

      if (!response.ok) {
        const error = normalizeApiError(response.status, null);
        return { ok: false, status: response.status, unauthenticated: error.unauthenticated, error };
      }

      const data = await response.json().catch(() => ({}));
      return { ok: true, status: response.status, data };
    } catch (err) {
      const wasExternallyAborted = Boolean(opts.signal && opts.signal.aborted && !timedOut);
      const error = normalizeApiError(null, err);
      return { ok: false, aborted: wasExternallyAborted, unauthenticated: false, error };
    } finally {
      clearTimeout(timeoutId);
      if (opts.signal) {
        opts.signal.removeEventListener("abort", onExternalAbort);
      }
    }
  }

  async function verifySession(options) {
    const result = await requestJson(SESSION_ENDPOINT, options);
    if (!result.ok) {
      return result;
    }
    const authenticated = Boolean(
      result.data && (result.data.authenticated === true || result.data.user)
    );
    if (!authenticated) {
      const error = normalizeApiError(401, null);
      return { ok: false, status: 401, unauthenticated: true, error };
    }
    return { ok: true, user: result.data.user || null };
  }

  async function fetchDashboardData(options) {
    const result = await requestJson(DASHBOARD_ENDPOINT, options);
    if (!result.ok) {
      return result;
    }
    return { ok: true, data: normalizeDashboardData(result.data) };
  }

  async function logout(options) {
    return requestJson(LOGOUT_ENDPOINT, { ...(options || {}), method: "POST" });
  }

  return {
    SESSION_ENDPOINT,
    DASHBOARD_ENDPOINT,
    LOGOUT_ENDPOINT,
    LOGIN_PAGE,
    REQUEST_TIMEOUT_MS,
    normalizeApiError,
    normalizeDashboardData,
    redirectToLogin,
    verifySession,
    fetchDashboardData,
    logout,
  };
});
