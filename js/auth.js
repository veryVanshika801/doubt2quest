/* ==========================================================================
   DOUBT2QUEST — Authentication Page Logic (js/auth.js)
   Handles Login, Signup, Show/Hide Password, Strength Meter & Forgot Password
   Connects to FastAPI endpoints: /api/auth/login, /api/auth/signup, /api/auth/forgot-password
   ========================================================================== */

(function () {
  "use strict";

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const EYE_OPEN_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const EYE_OFF_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

  function setFieldError(fieldName, errorId, message) {
    const field = document.querySelector(`[data-field="${fieldName}"]`);
    const errEl = document.getElementById(errorId);
    if (field) field.classList.toggle("is-invalid", Boolean(message));
    if (errEl) errEl.textContent = message || "";
  }

  function showAlert(alertId, textId, message, variant = "error") {
    const box = document.getElementById(alertId);
    const text = document.getElementById(textId);
    if (!box || !text) return;
    box.className = `alert alert--${variant}`;
    text.textContent = message;
    box.hidden = false;
  }

  function hideAlert(alertId) {
    const box = document.getElementById(alertId);
    if (box) box.hidden = true;
  }

  function setButtonLoading(button, isLoading, loadingLabel, defaultLabel) {
    if (!button) return;
    button.disabled = isLoading;
    if (isLoading) {
      button.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${loadingLabel}</span>`;
    } else {
      button.textContent = defaultLabel;
    }
  }

  /* Password Show / Hide Toggles */
  function initPasswordToggles() {
    document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = document.getElementById(btn.getAttribute("data-toggle-password"));
        if (!input) return;
        const willShow = input.type === "password";
        input.type = willShow ? "text" : "password";
        btn.setAttribute("aria-pressed", String(willShow));
        btn.setAttribute("aria-label", willShow ? "Hide password" : "Show password");
        btn.innerHTML = willShow ? EYE_OFF_SVG : EYE_OPEN_SVG;
      });
    });
  }

  /* Password Strength Calculator (Signup) */
  function evaluateStrength(value) {
    if (!value) return { level: 0, label: "" };
    let score = 0;
    if (value.length >= 8) score += 1;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
    if (/\d/.test(value)) score += 1;
    if (/[^A-Za-z0-9]/.test(value)) score += 1;
    const labels = ["", "Weak", "Fair", "Good", "Strong"];
    return { level: Math.max(1, score), label: labels[Math.max(1, score)] };
  }

  function initPasswordStrength() {
    const input = document.getElementById("signup-password");
    const meter = document.getElementById("password-strength");
    const label = document.getElementById("password-strength-label");
    if (!input || !meter || !label) return;

    input.addEventListener("input", () => {
      const { level, label: text } = evaluateStrength(input.value);
      meter.setAttribute("data-level", String(level));
      label.textContent = text;
    });
  }

  /* Interactive Subject Selector Buttons (Signup) */
  function initSubjectSelector() {
    const container = document.getElementById("subject-selector");
    if (!container) return;

    container.querySelectorAll("[data-subject]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const active = btn.getAttribute("aria-pressed") === "true";
        btn.setAttribute("aria-pressed", String(!active));
        setFieldError("subjects", "signup-subjects-error", "");
      });
    });
  }

  function getSelectedSubjects() {
    return Array.from(document.querySelectorAll("#subject-selector [data-subject][aria-pressed='true']")).map((btn) =>
      btn.getAttribute("data-subject")
    );
  }

  /* Forgot Password Modal (Login) */
  function initForgotModal() {
    const modal = document.getElementById("forgot-modal");
    const openBtn = document.getElementById("open-forgot-modal");
    const closeBtn = document.getElementById("close-forgot-modal");
    const form = document.getElementById("forgot-form");
    const emailInput = document.getElementById("forgot-email");
    const submitBtn = document.getElementById("forgot-submit");
    if (!modal || !openBtn) return;

    const setOpen = (isOpen) => {
      modal.classList.toggle("is-open", isOpen);
      modal.setAttribute("aria-hidden", String(!isOpen));
      if (isOpen) {
        hideAlert("forgot-alert");
        setFieldError("forgot-email", "forgot-email-error", "");
        const loginEmail = document.getElementById("login-email");
        if (loginEmail && loginEmail.value.trim() && !emailInput.value) {
          emailInput.value = loginEmail.value.trim();
        }
        window.setTimeout(() => emailInput.focus(), 100);
      }
    };

    openBtn.addEventListener("click", () => setOpen(true));
    if (closeBtn) closeBtn.addEventListener("click", () => setOpen(false));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("is-open")) setOpen(false);
    });

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideAlert("forgot-alert");
        const email = emailInput.value.trim();
        if (!EMAIL_REGEX.test(email)) {
          setFieldError("forgot-email", "forgot-email-error", "Please enter a valid email address.");
          return;
        }
        setFieldError("forgot-email", "forgot-email-error", "");
        setButtonLoading(submitBtn, true, "Sending...", "Send Reset Request");

        try {
          const res = await window.D2Q.apiFetch("/api/auth/forgot-password", {
            method: "POST",
            body: JSON.stringify({ email }),
          });
          showAlert(
            "forgot-alert",
            "forgot-alert-text",
            res.message || "If an account exists for that email, reset instructions have been prepared.",
            "success"
          );
          window.D2Q.showToast("Reset request submitted.", "success");
        } catch (err) {
          showAlert("forgot-alert", "forgot-alert-text", err.message, "error");
        } finally {
          setButtonLoading(submitBtn, false, "Sending...", "Send Reset Request");
        }
      });
    }
  }

  /* Login Form Handler */
  function initLoginForm() {
    const form = document.getElementById("login-form");
    if (!form) return;

    const emailInput = document.getElementById("login-email");
    const passwordInput = document.getElementById("login-password");
    const rememberInput = document.getElementById("login-remember");
    const submitBtn = document.getElementById("login-submit");

    const savedEmail = localStorage.getItem(window.D2Q.REMEMBER_EMAIL_KEY);
    if (savedEmail && emailInput) {
      emailInput.value = savedEmail;
      if (rememberInput) rememberInput.checked = true;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideAlert("login-alert");

      const email = emailInput.value.trim();
      const password = passwordInput.value;
      let valid = true;

      if (!EMAIL_REGEX.test(email)) {
        setFieldError("email", "login-email-error", "Please enter a valid email address.");
        valid = false;
      } else {
        setFieldError("email", "login-email-error", "");
      }

      if (!password) {
        setFieldError("password", "login-password-error", "Please enter your password.");
        valid = false;
      } else {
        setFieldError("password", "login-password-error", "");
      }

      if (!valid) return;

      setButtonLoading(submitBtn, true, "Logging in...", "Log In");
      let succeeded = false;

      try {
        const data = await window.D2Q.apiFetch("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({
            email,
            password,
            remember_me: Boolean(rememberInput && rememberInput.checked),
          }),
        });

        if (rememberInput && rememberInput.checked) {
          localStorage.setItem(window.D2Q.REMEMBER_EMAIL_KEY, email);
        } else {
          localStorage.removeItem(window.D2Q.REMEMBER_EMAIL_KEY);
        }

        succeeded = true;
        window.D2Q.setSession(data.access_token, data.user, Boolean(rememberInput && rememberInput.checked));
        window.D2Q.showToast("Welcome back! Opening your dashboard...", "success");
        window.setTimeout(() => {
          window.location.href = "pages/dashboard.html";
        }, 450);
      } catch (err) {
        showAlert("login-alert", "login-alert-text", err.message, "error");
      } finally {
        if (!succeeded) setButtonLoading(submitBtn, false, "Logging in...", "Log In");
      }
    });
  }

  /* Demo Login Handler */
  function initDemoLogin() {
    const button = document.getElementById("demo-login");
    if (!button) return;

    button.addEventListener("click", async () => {
      hideAlert("login-alert");
      setButtonLoading(button, true, "Opening demo...", "Explore with Demo Account");

      try {
        const data = await window.D2Q.apiFetch("/api/auth/demo-login", {
          method: "POST",
          body: JSON.stringify({}),
        });

        window.D2Q.setSession(data.access_token, data.user, false);
        window.D2Q.showToast("Demo account ready. Welcome to DOUBT2QUEST!", "success");
        window.setTimeout(() => {
          window.location.href = "pages/dashboard.html";
        }, 450);
      } catch (err) {
        showAlert(
          "login-alert",
          "login-alert-text",
          err.message || "Demo login could not be started. Make sure the backend is running.",
          "error"
        );
        setButtonLoading(button, false, "Opening demo...", "Explore with Demo Account");
      }
    });
  }

  /* Signup Form Handler */
  function initSignupForm() {
    const form = document.getElementById("signup-form");
    if (!form) return;

    const nameInput = document.getElementById("signup-name");
    const emailInput = document.getElementById("signup-email");
    const passwordInput = document.getElementById("signup-password");
    const confirmInput = document.getElementById("signup-confirm");
    const levelSelect = document.getElementById("signup-level");
    const submitBtn = document.getElementById("signup-submit");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideAlert("signup-alert");

      const fullName = nameInput.value.trim();
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      const confirmPassword = confirmInput.value;
      const learningLevel = levelSelect.value;
      const preferredSubjects = getSelectedSubjects();
      let valid = true;

      if (fullName.length < 2) {
        setFieldError("full_name", "signup-name-error", "Enter your full name (at least 2 characters).");
        valid = false;
      } else {
        setFieldError("full_name", "signup-name-error", "");
      }

      if (!EMAIL_REGEX.test(email)) {
        setFieldError("email", "signup-email-error", "Enter a valid email address.");
        valid = false;
      } else {
        setFieldError("email", "signup-email-error", "");
      }

      if (
        password.length < 8 ||
        !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) ||
        !/\d/.test(password) ||
        new TextEncoder().encode(password).length > 72
      ) {
        setFieldError(
          "password",
          "signup-password-error",
          "Use 8+ chars (max 72 bytes) with uppercase, lowercase, and a number."
        );
        valid = false;
      } else {
        setFieldError("password", "signup-password-error", "");
      }

      if (confirmPassword !== password) {
        setFieldError("confirm_password", "signup-confirm-error", "Passwords do not match.");
        valid = false;
      } else {
        setFieldError("confirm_password", "signup-confirm-error", "");
      }

      if (!learningLevel) {
        setFieldError("learning_level", "signup-level-error", "Choose your learning level.");
        valid = false;
      } else {
        setFieldError("learning_level", "signup-level-error", "");
      }

      if (preferredSubjects.length === 0) {
        setFieldError("subjects", "signup-subjects-error", "Select at least one preferred subject.");
        valid = false;
      } else {
        setFieldError("subjects", "signup-subjects-error", "");
      }

      if (!valid) return;

      setButtonLoading(submitBtn, true, "Creating account...", "Create Account");

      try {
        const data = await window.D2Q.apiFetch("/api/auth/signup", {
          method: "POST",
          body: JSON.stringify({
            full_name: fullName,
            email,
            password,
            confirm_password: confirmPassword,
            learning_level: learningLevel,
            preferred_subjects: preferredSubjects,
          }),
        });

        window.D2Q.setSession(data.access_token, data.user, true);
        window.D2Q.showToast("Account created! Redirecting to your dashboard...", "success");
        window.setTimeout(() => {
          window.location.href = "pages/dashboard.html";
        }, 450);
      } catch (err) {
        showAlert("signup-alert", "signup-alert-text", err.message, "error");
      } finally {
        setButtonLoading(submitBtn, false, "Creating account...", "Create Account");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initPasswordToggles();
    initPasswordStrength();
    initSubjectSelector();
    initForgotModal();
    initLoginForm();
    initDemoLogin();
    initSignupForm();
  });
})();
