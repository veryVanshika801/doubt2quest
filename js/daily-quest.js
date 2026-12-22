/* DOUBT2QUEST — Daily Quest (js/daily-quest.js) */
(function () {
  "use strict";

  const TODAY = window.D2Q.localDateISO();
  const CLAIM_KEY = "d2q_daily_claimed_" + TODAY;
  const STEPS_KEY = "d2q_daily_steps_" + TODAY;
  let savedSteps = {};
  try {
    savedSteps = JSON.parse(localStorage.getItem(STEPS_KEY)) || {};
  } catch {
    savedSteps = {};
  }
  const STEPS = [
    { id: 1, title: "Review recursion base-case concept", meta: "Reading · 2 min", done: true },
    { id: 2, title: "Trace factorial(4) call stack frames", meta: "Mini drill · 4 min", done: false },
    { id: 3, title: "Complete one recursion practice question", meta: "Checkpoint · 4 min", done: false },
  ].map((s) => ({ ...s, done: savedSteps[s.id] !== undefined ? savedSteps[s.id] : s.done }));

  function saveSteps() {
    localStorage.setItem(STEPS_KEY, JSON.stringify(Object.fromEntries(STEPS.map((s) => [s.id, s.done]))));
  }

  function render() {
    const doneCount = STEPS.filter((s) => s.done).length;
    const pct = Math.round((doneCount / STEPS.length) * 100);
    const claimed = localStorage.getItem(CLAIM_KEY) === "1";

    document.getElementById("dq-progress-text").textContent = `${doneCount} / ${STEPS.length} completed`;
    document.getElementById("dq-progress-bar").style.width = `${pct}%`;
    document.getElementById("dq-status-label").textContent = claimed ? "Completed & Claimed" : doneCount === STEPS.length ? "Ready to Claim" : "In Progress";

    const claimBtn = document.getElementById("dq-claim-btn");
    claimBtn.disabled = claimed || doneCount < STEPS.length;
    claimBtn.textContent = claimed ? "Reward Already Claimed Today" : "Claim +60 XP Reward";

    document.getElementById("dq-steps-list").innerHTML = STEPS.map(
      (s) => `<div class="list-item"><div class="list-item__main"><div class="list-item__title">${s.id}. ${s.title}</div><div class="list-item__meta">${s.meta}</div></div><button type="button" class="btn ${s.done ? "btn--ghost" : "btn--outline"} btn--sm" data-dq-step="${s.id}" ${claimed ? "disabled" : ""}>${s.done ? "Completed" : "Mark Done"}</button></div>`
    ).join("");

    document.querySelectorAll("[data-dq-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const st = STEPS.find((x) => x.id === Number(btn.getAttribute("data-dq-step")));
        if (!st || claimed) return;
        st.done = !st.done;
        saveSteps();
        render();
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    render();
    document.getElementById("dq-claim-btn").addEventListener("click", () => {
      if (localStorage.getItem(CLAIM_KEY) === "1") {
        window.D2Q.showToast("Daily reward was already claimed today.", "info");
        return;
      }
      if (STEPS.some((s) => !s.done)) return;
      localStorage.setItem(CLAIM_KEY, "1");
      window.D2Q.showToast("Claimed +60 XP preview! Duplicate claims are blocked today.", "success");
      render();
    });
  });
})();
