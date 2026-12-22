/* ==========================================================================
   DOUBT2QUEST — Shared Frontend Utilities & App Shell (js/main.js)
   Preserves Phase 1 API/auth/landing utilities and adds shared 18-page sidebar/topbar
   ========================================================================== */

(function () {
  "use strict";

  const TOKEN_KEY = "d2q_access_token";
  const USER_KEY = "d2q_user";
  const REMEMBER_EMAIL_KEY = "d2q_remember_email";
  const SIDEBAR_KEY = "d2q_sidebar_collapsed";
  const PROFILE_PREFS_KEY = "d2q_profile_prefs";

  function getApiBaseUrl() {
    if (window.D2Q_API_BASE_URL) {
      return window.D2Q_API_BASE_URL.replace(/\/+$/, "");
    }
    const { protocol, hostname, port } = window.location;
    if (protocol === "file:") return "http://127.0.0.1:8000";
    if (port === "8000") return "";
    if (hostname === "localhost" || hostname === "127.0.0.1") return "http://127.0.0.1:8000";
    return "";
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
  }

  function localDateISO(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function getUser() {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function getDemoStudent() {
    const saved = getUser();
    let prefs = {};
    try {
      prefs = JSON.parse(localStorage.getItem(PROFILE_PREFS_KEY) || "{}") || {};
    } catch {
      prefs = {};
    }
    const name = (saved && saved.full_name) || prefs.full_name || "Student";
    const email = (saved && saved.email) || prefs.email || "student@doubt2quest.local";
    const level = (saved && saved.learning_level) || prefs.learning_level || "Undergraduate";
    const subjects = (saved && saved.preferred_subjects) || prefs.preferred_subjects || ["Mathematics", "Computer Science", "Physics"];
    const initials = name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "ST";
    return {
      full_name: name,
      email,
      learning_level: level,
      preferred_subjects: subjects,
      initials,
      xp: 1240,
      user_level: 4,
      streak: 6,
      isLive: Boolean(saved),
    };
  }

  function setSession(token, user, remember = true) {
    clearSession();
    const store = remember ? localStorage : sessionStorage;
    if (token) store.setItem(TOKEN_KEY, token);
    if (user) store.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  }

  async function apiFetch(endpoint, options = {}) {
    const baseUrl = getApiBaseUrl();
    const url = `${baseUrl}${endpoint.startsWith("/") ? endpoint : "/" + endpoint}`;
    const headers = Object.assign({}, options.headers || {});
    const token = getToken();

    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }

    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
    if (options.body && !isFormData && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    const controller = new AbortController();
    const timeoutMs = options.timeoutMs || 15000;
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      const contentType = response.headers.get("content-type") || "";
      const payload = contentType.includes("application/json")
        ? await response.json()
        : await response.text();

      if (!response.ok) {
        let message = `Request failed (${response.status})`;
        if (payload && typeof payload === "object") {
          if (typeof payload.detail === "string") {
            message = payload.detail;
          } else if (Array.isArray(payload.detail) && payload.detail.length > 0) {
            message = payload.detail.map((d) => d.msg || String(d)).join(" ");
          } else if (payload.message) {
            message = payload.message;
          }
        }
        const err = new Error(message);
        err.status = response.status;
        err.payload = payload;
        throw err;
      }

      return payload;
    } catch (error) {
      if (error.name === "AbortError") {
        const err = new Error("The request timed out. Please check that the FastAPI backend is running.");
        err.isNetwork = true;
        throw err;
      }
      if (error instanceof TypeError) {
        const err = new Error(
          `Could not reach the FastAPI server at ${baseUrl || window.location.origin}. Start it locally with uvicorn to submit requests.`
        );
        err.isNetwork = true;
        throw err;
      }
      throw error;
    } finally {
      window.clearTimeout(timer);
    }
  }

  function showToast(message, type = "info", durationMs = 3400) {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `toast ${type === "success" ? "toast--success" : type === "error" ? "toast--error" : ""}`;
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("is-visible"));

    window.setTimeout(() => {
      toast.classList.remove("is-visible");
      window.setTimeout(() => toast.remove(), 260);
    }, durationMs);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* Landing Page Helpers (Phase 1) */
  function initHeaderScroll() {
    const header = document.getElementById("site-header");
    if (!header) return;
    const onScroll = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 18);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initMobileDrawer() {
    const openBtn = document.getElementById("mobile-menu-open");
    const closeBtn = document.getElementById("mobile-menu-close");
    const drawer = document.getElementById("mobile-drawer");
    if (!openBtn || !drawer) return;

    const setOpen = (isOpen) => {
      drawer.classList.toggle("is-open", isOpen);
      drawer.setAttribute("aria-hidden", String(!isOpen));
      openBtn.setAttribute("aria-expanded", String(isOpen));
      document.body.style.overflow = isOpen ? "hidden" : "";
    };

    openBtn.addEventListener("click", () => setOpen(true));
    if (closeBtn) closeBtn.addEventListener("click", () => setOpen(false));
    drawer.addEventListener("click", (e) => {
      if (e.target === drawer) setOpen(false);
    });
    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) {
        setOpen(false);
        openBtn.focus();
      }
    });
  }

  function initToolTabs() {
    const tabs = Array.from(document.querySelectorAll("[data-tool-tab]"));
    if (tabs.length === 0) return;

    const activateTab = (targetId) => {
      tabs.forEach((tab) => {
        const isActive = tab.getAttribute("data-tool-tab") === targetId;
        tab.setAttribute("aria-selected", String(isActive));
        const panel = document.getElementById(tab.getAttribute("data-tool-tab"));
        if (panel) panel.hidden = !isActive;
      });
    };

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => activateTab(tab.getAttribute("data-tool-tab")));
    });

    document.querySelectorAll("[data-jump-tab]").forEach((link) => {
      link.addEventListener("click", () => {
        const targetId = link.getAttribute("data-jump-tab");
        if (targetId) activateTab(targetId);
      });
    });
  }

  function initImageFallbacks() {
    document.querySelectorAll("img").forEach((img) => {
      img.addEventListener("error", () => {
        const frame = img.closest(".illustration-frame");
        if (frame) {
          img.style.display = "none";
          frame.classList.add("img-failed");
        }
      });
    });
  }

  function initRevealObserver() {
    const items = document.querySelectorAll(".reveal");
    if (items.length === 0 || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove("is-waiting");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    items.forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.96) {
        el.classList.add("is-waiting");
        observer.observe(el);
      }
    });
  }

  /* ==========================================================================
     Shared 18-Page Student App Shell (Sidebar + Topbar)
     ========================================================================== */
  const NAV_GROUPS = [
    {
      label: "Core Learning",
      items: [
        { id: "dashboard", label: "Dashboard", href: "dashboard.html", icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>' },
        { id: "doubt", label: "Ask a Doubt", href: "doubt.html", icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5"/><circle cx="12" cy="15.8" r="0.6" fill="currentColor"/>' },
        { id: "quest", label: "Learning Quests", href: "quest.html", icon: '<polygon points="12 2 15 8.5 22 9.3 17 14 18.4 21 12 17.5 5.6 21 7 14 2 9.3 9 8.5 12 2"/>' },
        { id: "quiz", label: "Quizzes", href: "quiz.html", icon: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
        { id: "flashcards", label: "Flashcards", href: "flashcards.html", icon: '<rect x="2" y="6" width="16" height="13" rx="2"/><path d="M6 6V4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-2"/>' },
      ],
    },
    {
      label: "Mastery & Insights",
      items: [
        { id: "knowledge-map", label: "Knowledge Map", href: "knowledge-map.html", icon: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M9 18h6M18 9v6M8.2 15.8l7.6-7.6"/>' },
        { id: "revision", label: "Revision", href: "revision.html", icon: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/><path d="M12 7v5l3 2"/>' },
        { id: "analytics", label: "Analytics", href: "analytics.html", icon: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>' },
        { id: "confidence", label: "Confidence Tracker", href: "confidence.html", icon: '<path d="M12 20V10"/><path d="M18 20v-4"/><path d="M6 20v-7"/><circle cx="12" cy="6" r="3"/>' },
      ],
    },
    {
      label: "Study Tools",
      items: [
        { id: "pdf-learning", label: "PDF Learning", href: "pdf-learning.html", icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>' },
        { id: "playground", label: "Playground", href: "playground.html", icon: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>' },
        { id: "planner", label: "Study Planner", href: "planner.html", icon: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' },
        { id: "achievements", label: "Achievements", href: "achievements.html", icon: '<circle cx="12" cy="8" r="6"/><path d="M8.2 13.9L7 22l5-3 5 3-1.2-8.1"/>' },
        { id: "daily-quest", label: "Daily Quest", href: "daily-quest.html", icon: '<path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z"/>' },
        { id: "syllabus", label: "Syllabus", href: "syllabus.html", icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' },
        { id: "library", label: "Library", href: "library.html", icon: '<path d="M4 4h4v16H4z"/><path d="M10 6h4v14h-4z"/><path d="M16 4l4 1v15h-4z"/>' },
      ],
    },
    {
      label: "Account",
      items: [
        { id: "profile", label: "Profile", href: "profile.html", icon: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>' },
        { id: "settings", label: "Settings", href: "settings.html", icon: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01A1.65 1.65 0 0 0 10 3.09V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>' },
      ],
    },
  ];

  const ALL_PAGES = NAV_GROUPS.flatMap((g) => g.items.map((item) => ({ ...item, group: g.label })));

  function initAppShell() {
    const shell = document.getElementById("app-shell");
    const sidebarEl = document.getElementById("app-sidebar");
    const topbarEl = document.getElementById("app-topbar");
    if (!shell || !sidebarEl || !topbarEl) return;

    const currentPage = document.body.getAttribute("data-page") || "dashboard";
    const pageTitle = document.body.getAttribute("data-title") || "Dashboard";
    const student = getDemoStudent();

    if (localStorage.getItem(SIDEBAR_KEY) === "1") {
      shell.classList.add("is-collapsed");
    }

    const navHtml = NAV_GROUPS.map(
      (group) => `
      <div>
        <div class="sidebar-group__label">${escapeHtml(group.label)}</div>
        <ul class="sidebar-list">
          ${group.items
            .map((item) => {
              const active = item.id === currentPage ? " is-active" : "";
              const aria = item.id === currentPage ? ' aria-current="page"' : "";
              return `<li>
                <a href="${item.href}" class="sidebar-link${active}" title="${escapeHtml(item.label)}"${aria}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${item.icon}</svg>
                  <span class="sidebar-link__text">${escapeHtml(item.label)}</span>
                </a>
              </li>`;
            })
            .join("")}
        </ul>
      </div>`
    ).join("");

    sidebarEl.innerHTML = `
      <div class="sidebar-head">
        <a href="../index.html" class="sidebar-brand" title="Back to Landing Page">
          <span class="sidebar-brand__mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" />
            </svg>
          </span>
          <span class="sidebar-brand__text">DOUBT2QUEST</span>
        </a>
        <button type="button" class="sidebar-collapse-btn" id="sidebar-collapse-btn" aria-label="Collapse sidebar" title="Toggle sidebar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      </div>
      <nav class="sidebar-nav" aria-label="Application navigation">${navHtml}</nav>
      <div class="sidebar-profile">
        <a href="profile.html" class="sidebar-profile__card" title="View profile">
          <span class="sidebar-avatar" aria-hidden="true">${escapeHtml(student.initials)}</span>
          <div class="sidebar-profile__info">
            <div class="sidebar-profile__name">${escapeHtml(student.full_name)}</div>
            <div class="sidebar-profile__meta tabular-nums">Level ${student.user_level} · ${student.xp.toLocaleString()} XP (demo)</div>
          </div>
        </a>
      </div>
    `;

    topbarEl.innerHTML = `
      <div class="topbar-left">
        <button type="button" class="topbar-mobile-btn" id="topbar-mobile-btn" aria-label="Open navigation menu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>
          </svg>
        </button>
        <div class="topbar-heading">
          <div class="topbar-breadcrumb">DOUBT2QUEST / ${escapeHtml(pageTitle)}</div>
          <div class="topbar-title">${escapeHtml(pageTitle)}</div>
        </div>
      </div>
      <div class="topbar-right">
        <div class="topbar-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/>
          </svg>
          <input type="search" id="global-nav-search" placeholder="Jump to any module..." aria-label="Search modules" autocomplete="off" />
          <div class="search-results-pop" id="global-search-results" hidden></div>
        </div>
        <a href="achievements.html" class="topbar-xp" title="Total XP (demo preview)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#FFC45E" stroke="#191919" stroke-width="2" aria-hidden="true"><polygon points="12 2 15 8.5 22 9.3 17 14 18.4 21 12 17.5 5.6 21 7 14 2 9.3 9 8.5 12 2"/></svg>
          <span>${student.xp.toLocaleString()} XP</span>
        </a>
        <div class="topbar-pop-wrap">
          <button type="button" class="topbar-icon-btn" id="notif-toggle-btn" aria-label="Notifications" aria-expanded="false">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
            <span class="topbar-notif-dot" aria-hidden="true"></span>
          </button>
          <div class="dropdown-menu dropdown-menu--wide" id="notif-menu" hidden>
            <div class="dropdown-header"><strong>Study Reminders</strong><span>Demo notifications</span></div>
            <div class="notif-item"><strong>Daily Quest Ready</strong><span>Complete today&apos;s recursion warm-up for +60 XP.</span></div>
            <div class="notif-item"><strong>Revision Queue Updated</strong><span>Organic Isomerism moved to High Priority.</span></div>
            <div class="notif-item"><strong>6-Day Streak Active</strong><span>Solve 1 doubt or quiz today to reach 7 days.</span></div>
          </div>
        </div>
        <div class="topbar-pop-wrap">
          <button type="button" class="topbar-avatar-btn" id="profile-toggle-btn" aria-label="Account menu" aria-expanded="false">${escapeHtml(student.initials)}</button>
          <div class="dropdown-menu" id="profile-menu" hidden>
            <div class="dropdown-header">
              <strong>${escapeHtml(student.full_name)}</strong>
              <span>${escapeHtml(student.email)}</span>
            </div>
            <a href="profile.html" class="dropdown-item">Profile &amp; Stats</a>
            <a href="settings.html" class="dropdown-item">Settings</a>
            <a href="../index.html" class="dropdown-item">Landing Page</a>
            <button type="button" class="dropdown-item dropdown-item--danger" id="logout-btn">Log Out</button>
          </div>
        </div>
      </div>
    `;

    // Backdrop for mobile drawer
    let backdrop = document.getElementById("sidebar-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "sidebar-backdrop";
      backdrop.className = "sidebar-backdrop";
      shell.appendChild(backdrop);
    }

    // Collapse Toggle (Desktop)
    const collapseBtn = document.getElementById("sidebar-collapse-btn");
    collapseBtn.addEventListener("click", () => {
      const next = !shell.classList.contains("is-collapsed");
      shell.classList.toggle("is-collapsed", next);
      localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
    });

    // Mobile Drawer
    const mobileBtn = document.getElementById("topbar-mobile-btn");
    const setMobileOpen = (open) => {
      shell.classList.toggle("is-mobile-open", open);
      backdrop.classList.toggle("is-open", open);
      document.body.style.overflow = open ? "hidden" : "";
    };
    mobileBtn.addEventListener("click", () => setMobileOpen(true));
    backdrop.addEventListener("click", () => setMobileOpen(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        notifMenu.hidden = true;
        profileMenu.hidden = true;
        searchPop.hidden = true;
      }
    });

    // Dropdowns
    const notifBtn = document.getElementById("notif-toggle-btn");
    const notifMenu = document.getElementById("notif-menu");
    const profileBtn = document.getElementById("profile-toggle-btn");
    const profileMenu = document.getElementById("profile-menu");

    notifBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = notifMenu.hidden;
      notifMenu.hidden = !willOpen;
      profileMenu.hidden = true;
      notifBtn.setAttribute("aria-expanded", String(willOpen));
    });

    profileBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = profileMenu.hidden;
      profileMenu.hidden = !willOpen;
      notifMenu.hidden = true;
      profileBtn.setAttribute("aria-expanded", String(willOpen));
    });

    document.addEventListener("click", () => {
      notifMenu.hidden = true;
      profileMenu.hidden = true;
      notifBtn.setAttribute("aria-expanded", "false");
      profileBtn.setAttribute("aria-expanded", "false");
    });

    // Global Quick Search
    const searchInput = document.getElementById("global-nav-search");
    const searchPop = document.getElementById("global-search-results");
    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        searchPop.hidden = true;
        return;
      }
      const matches = ALL_PAGES.filter(
        (p) => p.label.toLowerCase().includes(q) || p.group.toLowerCase().includes(q)
      );
      if (matches.length === 0) {
        searchPop.innerHTML = `<div style="padding:0.65rem;font-size:0.83rem;color:#777;">No matching module</div>`;
      } else {
        searchPop.innerHTML = matches
          .map((m) => `<a href="${m.href}"><span>${escapeHtml(m.label)}</span><span style="font-size:0.74rem;color:#777;">${escapeHtml(m.group)}</span></a>`)
          .join("");
      }
      searchPop.hidden = false;
    });

    // Logout (calls FastAPI to rotate token_version when authenticated, then clears client storage)
    document.getElementById("logout-btn").addEventListener("click", async () => {
      await performLogout();
    });
  }

  function refreshShellIdentity() {
    const s = getDemoStudent();
    document.querySelectorAll(".sidebar-avatar, .topbar-avatar-btn").forEach((el) => {
      el.textContent = s.initials;
    });
    const sideName = document.querySelector(".sidebar-profile__name");
    if (sideName) sideName.textContent = s.full_name;
    const menuName = document.querySelector("#profile-menu .dropdown-header strong");
    if (menuName) menuName.textContent = s.full_name;
    const menuEmail = document.querySelector("#profile-menu .dropdown-header span");
    if (menuEmail) menuEmail.textContent = s.email;
  }

  /**
   * Token Storage Strategy (Local Prototype):
   * Because VS Code Live Server (port 5500) and FastAPI (port 8000) run on different
   * origins during local development, this prototype stores the Bearer JWT in
   * localStorage (when "Remember me" is checked) or sessionStorage.
   * For production same-origin HTTPS deployments, migrate to Secure, HttpOnly, SameSite cookies
   * to reduce XSS exposure.
   */
  async function performLogout() {
    if (getToken()) {
      try {
        await apiFetch("/api/auth/logout", { method: "POST" });
      } catch {
        // Proceed with client-side cleanup even if backend is temporarily unreachable.
      }
    }
    clearSession();
    showToast("Logged out. Redirecting to login...", "success");
    window.setTimeout(() => {
      window.location.href = "../login.html";
    }, 450);
  }

  /* Profile & Settings shared handlers (connected to /api/auth/me & /api/auth/password) */
  async function initProfilePage() {
    const root = document.getElementById("profile-page-root");
    if (!root) return;

    const renderUser = (s) => {
      const set = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };
      const initials = (s.full_name || "ST")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join("") || "ST";
      set("profile-avatar-lg", initials);
      set("profile-name", s.full_name || "Student");
      set("profile-email", s.email || "");
      set("profile-level-text", (s.learning_level || "undergraduate").replace("_", " "));
      const subjWrap = document.getElementById("profile-subjects");
      if (subjWrap) {
        const subjects = Array.isArray(s.preferred_subjects) ? s.preferred_subjects : [];
        subjWrap.innerHTML = subjects
          .map((sub) => `<span class="subject-option" aria-pressed="true" style="cursor:default;">${escapeHtml(sub)}</span>`)
          .join("");
      }
    };

    renderUser(getDemoStudent());

    if (getToken()) {
      try {
        const liveUser = await apiFetch("/api/auth/me");
        const remember = Boolean(localStorage.getItem(TOKEN_KEY));
        setSession(getToken(), liveUser, remember);
        renderUser(liveUser);
      } catch (err) {
        if (err.status === 401) {
          clearSession();
          showToast("Your session expired. Please log in again.", "error");
        }
      }
    }
  }

  function initSettingsPage() {
    const form = document.getElementById("settings-profile-form");
    if (!form) return;
    const s = getDemoStudent();
    const nameEl = document.getElementById("set-name");
    const emailEl = document.getElementById("set-email");
    const levelEl = document.getElementById("set-level");
    if (nameEl) nameEl.value = s.full_name;
    if (emailEl) {
      emailEl.value = s.email;
      emailEl.readOnly = Boolean(getToken());
    }
    if (levelEl) levelEl.value = s.learning_level.toLowerCase().replace(/\s+/g, "_");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fullName = nameEl.value.trim();
      const learningLevel = levelEl.value;
      if (fullName.length < 2) {
        showToast("Full name must be at least 2 characters.", "error");
        return;
      }

      if (getToken()) {
        try {
          const updated = await apiFetch("/api/auth/me", {
            method: "PUT",
            body: JSON.stringify({
              full_name: fullName,
              learning_level: learningLevel,
            }),
          });
          setSession(getToken(), updated, Boolean(localStorage.getItem(TOKEN_KEY)));
          showToast("Profile updated on FastAPI backend.", "success");
          refreshShellIdentity();
          return;
        } catch (err) {
          showToast(err.message, "error");
          return;
        }
      }

      const prefs = {
        full_name: fullName,
        email: emailEl.value.trim() || "student@doubt2quest.local",
        learning_level: learningLevel,
        preferred_subjects: s.preferred_subjects,
      };
      localStorage.setItem(PROFILE_PREFS_KEY, JSON.stringify(prefs));
      showToast("Saved locally (log in with FastAPI running to sync to SQLite).", "info");
      refreshShellIdentity();
    });

    const pwdForm = document.getElementById("settings-password-form");
    if (pwdForm) {
      pwdForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const current = document.getElementById("set-current-password").value;
        const next = document.getElementById("set-new-password").value;
        const confirm = document.getElementById("set-confirm-password").value;

        if (!current) {
          showToast("Enter your current password.", "error");
          return;
        }
        if (next.length < 8 || !/[A-Z]/.test(next) || !/[a-z]/.test(next) || !/\d/.test(next)) {
          showToast("New password needs 8+ chars, uppercase, lowercase, and a digit.", "error");
          return;
        }
        if (next !== confirm) {
          showToast("New passwords do not match.", "error");
          return;
        }
        if (!getToken()) {
          showToast("Please log in against the FastAPI backend to change your password.", "error");
          return;
        }

        try {
          const rotated = await apiFetch("/api/auth/password", {
            method: "PATCH",
            body: JSON.stringify({
              current_password: current,
              new_password: next,
              confirm_new_password: confirm,
            }),
          });
          setSession(rotated.access_token, rotated.user, Boolean(localStorage.getItem(TOKEN_KEY)));
          pwdForm.reset();
          showToast("Password updated and active session rotated.", "success");
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    }

    const logoutBtn = document.getElementById("settings-logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await performLogout();
      });
    }

    const PREF_FIELD = {
      "Daily Quest Reminder": "notify_daily_quest",
      "Weak Topic Alerts": "notify_weak_topics",
      "Weekly Progress Digest": "notify_weekly_digest",
    };
    document.querySelectorAll("[data-pref-toggle]").forEach((toggle) => {
      const field = PREF_FIELD[toggle.getAttribute("data-pref-toggle")];
      const savedUser = getUser();
      if (savedUser && field && field in savedUser) toggle.checked = Boolean(savedUser[field]);

      toggle.addEventListener("change", async () => {
        if (!field) return;
        if (!getToken()) {
          toggle.checked = !toggle.checked;
          showToast("Log in to save notification preferences.", "error");
          return;
        }
        try {
          const updated = await apiFetch("/api/auth/me", {
            method: "PUT",
            body: JSON.stringify({ [field]: toggle.checked }),
          });
          setSession(getToken(), updated, Boolean(localStorage.getItem(TOKEN_KEY)));
          showToast("Preference saved.", "success", 2000);
        } catch (err) {
          toggle.checked = !toggle.checked;
          showToast(err.message, "error");
        }
      });
    });
  }

  window.D2Q = {
    REMEMBER_EMAIL_KEY,
    getApiBaseUrl,
    getToken,
    getUser,
    getDemoStudent,
    setSession,
    clearSession,
    apiFetch,
    showToast,
    escapeHtml,
    localDateISO,
  };

  document.addEventListener("DOMContentLoaded", () => {
    initHeaderScroll();
    initMobileDrawer();
    initToolTabs();
    initImageFallbacks();
    initRevealObserver();
    initAppShell();
    initProfilePage();
    initSettingsPage();
  });
})();
