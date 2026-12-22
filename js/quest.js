/* DOUBT2QUEST — Learning Quests (js/quest.js) */
(function () {
  "use strict";

  const QUESTS = [
    { id: 1, title: "Limits & Continuity Explorer", subject: "Mathematics", diff: "Intermediate", xp: 150, done: 3, total: 4, objective: "Master left/right limits, removable discontinuities, and epsilon intuition.", steps: ["Read concept summary", "Trace 3 limit graphs", "Solve removable hole problem", "Complete checkpoint quiz"] },
    { id: 2, title: "Newton's Laws in Motion", subject: "Physics", diff: "Beginner", xp: 120, done: 2, total: 5, objective: "Draw free-body diagrams and compute net force on inclined planes.", steps: ["Review inertia principle", "Identify action-reaction pairs", "Draw 2 force diagrams", "Calculate friction force", "Complete mini quiz"] },
    { id: 3, title: "Recursion & Call Stack Mastery", subject: "Computer Science", diff: "Intermediate", xp: 180, done: 1, total: 4, objective: "Understand base cases, recursive steps, and stack frame unwinding.", steps: ["Base case check", "Dry run factorial(4)", "Trace tree traversal", "Playground practice"] },
    { id: 4, title: "Chemical Equilibrium Shift", subject: "Chemistry", diff: "Advanced", xp: 200, done: 0, total: 4, objective: "Predict Le Chatelier shifts under pressure, temperature, and concentration changes.", steps: ["Write Kp expression", "Pressure shift drills", "Temperature effect analysis", "Timed assessment"] },
    { id: 5, title: "Definite Integrals & Area", subject: "Mathematics", diff: "Intermediate", xp: 160, done: 4, total: 4, objective: "Connect Riemann sums with the Fundamental Theorem of Calculus.", steps: ["Riemann sum intuition", "Antiderivative rules", "Area between curves", "Final mastery check"] },
    { id: 6, title: "Graph Traversal BFS vs DFS", subject: "Computer Science", diff: "Advanced", xp: 210, done: 0, total: 5, objective: "Choose cleanly between queue-driven BFS and stack-driven DFS.", steps: ["Adjacency list setup", "Trace BFS shortest path", "Trace DFS cycle detection", "Time complexity check", "Challenge quiz"] },
  ];

  let activeCat = "All";
  let activeDiff = "All";
  let activeQuest = null;

  function render() {
    const grid = document.getElementById("quests-grid");
    if (!grid) return;
    const filtered = QUESTS.filter((q) => (activeCat === "All" || q.subject === activeCat) && (activeDiff === "All" || q.diff === activeDiff));
    if (filtered.length === 0) {
      grid.innerHTML = `<div class="surface-card" style="grid-column:1/-1;text-align:center;"><p class="text-muted">No quests match these filters.</p></div>`;
      return;
    }
    grid.innerHTML = filtered
      .map((q) => {
        const pct = Math.round((q.done / q.total) * 100);
        const label = pct === 100 ? "Completed" : pct > 0 ? "Continue Quest" : "Start Quest";
        return `<article class="surface-card" style="display:flex;flex-direction:column;gap:0.75rem;">
          <div class="meta-line"><span>${q.subject}</span><span>·</span><span>${q.diff}</span><span>·</span><strong class="tabular-nums">${q.xp} XP</strong></div>
          <h2 class="card-title" style="font-size:1.12rem;">${q.title}</h2>
          <p class="text-muted" style="font-size:0.88rem;flex:1;">${q.objective}</p>
          <div>
            <div class="meta-line" style="justify-content:space-between;margin-bottom:0.3rem;"><span>${q.done}/${q.total} steps</span><span class="tabular-nums">${pct}%</span></div>
            <div class="progress-track"><div class="progress-fill ${pct === 100 ? "progress-fill--success" : "progress-fill--yellow"}" style="width:${pct}%;"></div></div>
          </div>
          <button type="button" class="btn ${pct === 100 ? "btn--outline" : "btn--dark"} btn--sm" data-open-quest="${q.id}">${label}</button>
        </article>`;
      })
      .join("");

    grid.querySelectorAll("[data-open-quest]").forEach((btn) => {
      btn.addEventListener("click", () => openModal(Number(btn.getAttribute("data-open-quest"))));
    });
  }

  function openModal(id) {
    const q = QUESTS.find((item) => item.id === id);
    if (!q) return;
    activeQuest = q;
    const modal = document.getElementById("quest-modal");
    document.getElementById("quest-modal-title").textContent = q.title;
    document.getElementById("quest-modal-meta").textContent = `${q.subject} · ${q.diff} · +${q.xp} XP (demo preview)`;
    document.getElementById("quest-modal-obj").textContent = q.objective;
    document.getElementById("quest-modal-steps").innerHTML = q.steps
      .map((step, i) => `<div class="list-item"><div class="list-item__main"><div class="list-item__title">${i + 1}. ${step}</div></div><span class="status-text ${i < q.done ? "status-text--ok" : "status-text--med"}">${i < q.done ? "Done" : "Pending"}</span></div>`)
      .join("");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  document.addEventListener("DOMContentLoaded", () => {
    render();
    document.querySelectorAll("[data-qcat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-qcat]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        activeCat = btn.getAttribute("data-qcat");
        render();
      });
    });
    const diffSel = document.getElementById("quest-diff-filter");
    if (diffSel) diffSel.addEventListener("change", () => { activeDiff = diffSel.value; render(); });

    const modal = document.getElementById("quest-modal");
    const close = () => { modal.classList.remove("is-open"); modal.setAttribute("aria-hidden", "true"); };
    document.getElementById("quest-modal-close").addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
    document.getElementById("quest-modal-done-btn").addEventListener("click", () => {
      if (!activeQuest) return;
      if (activeQuest.done === activeQuest.total) {
        window.D2Q.showToast("This quest is already completed.", "info");
        close();
        return;
      }
      activeQuest.done = activeQuest.total;
      window.D2Q.showToast(`Quest preview completed (+${activeQuest.xp} XP syncs in Phase 6).`, "success");
      close();
      render();
    });
  });
})();
