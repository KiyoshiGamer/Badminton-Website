(function (root, factory) {
  const mod = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = mod;
  }
  if (root && typeof document !== "undefined" && root.DashboardAPI) {
    const controller = mod.createDashboardController({
      api: root.DashboardAPI,
      doc: document,
      win: root,
    });
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => controller.init());
    } else {
      controller.init();
    }
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  function createListItem(doc, titleText, metaText, badgeText) {
    const li = doc.createElement("li");
    li.className = "dash-list-item";

    const info = doc.createElement("div");
    const title = doc.createElement("span");
    title.className = "dash-item-title";
    title.textContent = titleText;
    info.appendChild(title);

    if (metaText) {
      const meta = doc.createElement("span");
      meta.className = "dash-item-meta";
      meta.textContent = metaText;
      info.appendChild(meta);
    }

    li.appendChild(info);

    if (badgeText) {
      const badge = doc.createElement("span");
      badge.className = "dash-status-badge";
      badge.textContent = badgeText;
      li.appendChild(badge);
    }

    return li;
  }

  function clearChildren(el) {
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function createDashboardController({ api, doc, win }) {
    const els = {
      main: doc.getElementById("dashboardMain"),
      loading: doc.getElementById("dashLoading"),
      error: doc.getElementById("dashError"),
      errorMessage: doc.getElementById("dashErrorMessage"),
      content: doc.getElementById("dashContent"),
      userBadge: doc.getElementById("userBadge"),
      userGreeting: doc.getElementById("userGreeting"),
      userTier: doc.getElementById("userTier"),
      statMatches: doc.getElementById("statMatches"),
      statWinRate: doc.getElementById("statWinRate"),
      statRank: doc.getElementById("statRank"),
      statUpcoming: doc.getElementById("statUpcoming"),
      bookingsList: doc.getElementById("bookingsList"),
      bookingsEmpty: doc.getElementById("bookingsEmpty"),
      activitiesList: doc.getElementById("activitiesList"),
      activitiesEmpty: doc.getElementById("activitiesEmpty"),
      retryBtn: doc.getElementById("retryBtn"),
      refreshBtn: doc.getElementById("refreshBtn"),
      logoutBtn: doc.getElementById("logoutBtn"),
    };

    let activeController = null;
    let requestSeq = 0;

    function setViewState(state, message) {
      const isLoading = state === "loading";
      els.main.setAttribute("aria-busy", String(isLoading));
      els.loading.hidden = !isLoading;
      els.error.hidden = state !== "error";
      els.content.hidden = state !== "populated";
      if (els.refreshBtn) {
        els.refreshBtn.disabled = isLoading;
      }
      if (state === "error" && els.errorMessage) {
        els.errorMessage.textContent = message || "Something went wrong while loading your data.";
      }
    }

    function renderList(listEl, emptyEl, items, mapItem) {
      clearChildren(listEl);
      if (!items.length) {
        emptyEl.hidden = false;
        return;
      }
      emptyEl.hidden = true;
      for (const item of items) {
        listEl.appendChild(mapItem(item));
      }
    }

    function renderDashboard(data) {
      if (els.userGreeting) {
        els.userGreeting.textContent = data.user.name;
      }
      if (els.userTier) {
        els.userTier.textContent = data.user.tier;
      }
      if (els.userBadge) {
        els.userBadge.hidden = false;
      }

      els.statMatches.textContent = String(data.stats.matchesPlayed);
      els.statWinRate.textContent = data.stats.winRate;
      els.statRank.textContent = data.stats.ladderRank;
      els.statUpcoming.textContent = String(data.stats.upcomingCount);

      renderList(els.bookingsList, els.bookingsEmpty, data.bookings, (b) => {
        const meta = [b.date, b.time].filter(Boolean).join(" • ");
        return createListItem(doc, b.court, meta, b.status);
      });

      renderList(els.activitiesList, els.activitiesEmpty, data.activities, (a) => {
        const meta = [a.detail, a.date].filter(Boolean).join(" • ");
        return createListItem(doc, a.title, meta, "");
      });

      setViewState("populated");
    }

    async function loadDashboard() {
      if (activeController) {
        activeController.abort();
      }
      const controller = new AbortController();
      activeController = controller;
      const seq = ++requestSeq;

      setViewState("loading");

      const sessionRes = await api.verifySession({ signal: controller.signal });
      if (seq !== requestSeq || sessionRes.aborted) {
        return;
      }
      if (!sessionRes.ok) {
        if (sessionRes.unauthenticated) {
          api.redirectToLogin();
          return;
        }
        setViewState("error", sessionRes.error && sessionRes.error.message);
        return;
      }

      const dataRes = await api.fetchDashboardData({ signal: controller.signal });
      if (seq !== requestSeq || dataRes.aborted) {
        return;
      }
      if (!dataRes.ok) {
        if (dataRes.unauthenticated) {
          api.redirectToLogin();
          return;
        }
        setViewState("error", dataRes.error && dataRes.error.message);
        return;
      }

      renderDashboard(dataRes.data);
    }

    async function handleLogout() {
      if (activeController) {
        activeController.abort();
      }
      if (els.logoutBtn) {
        els.logoutBtn.disabled = true;
      }
      await api.logout();
      api.redirectToLogin();
    }

    function init() {
      if (els.retryBtn) {
        els.retryBtn.addEventListener("click", () => loadDashboard());
      }
      if (els.refreshBtn) {
        els.refreshBtn.addEventListener("click", () => loadDashboard());
      }
      if (els.logoutBtn) {
        els.logoutBtn.addEventListener("click", () => handleLogout());
      }
      if (win && typeof win.addEventListener === "function") {
        win.addEventListener("pagehide", () => {
          if (activeController) {
            activeController.abort();
          }
        });
      }
      return loadDashboard();
    }

    return {
      init,
      loadDashboard,
      handleLogout,
      renderDashboard,
      setViewState,
    };
  }

  return { createDashboardController };
});
