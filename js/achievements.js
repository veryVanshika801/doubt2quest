/* DOUBT2QUEST — Achievements & Badges (js/achievements.js) */
(function () {
  "use strict";

  const BADGES = [
    { title: "First Doubt Solved", desc: "Submit your first question to the AI Doubt Solver.", earned: true, pct: 100, xp: 50 },
    { title: "Quiz Explorer", desc: "Complete 5 practice quizzes across any subjects.", earned: true, pct: 100, xp: 100 },
    { title: "Knowledge Seeker", desc: "Save 10 helpful explanations or PDFs in your library.", earned: true, pct: 100, xp: 120 },
    { title: "Seven-Day Streak", desc: "Study at least once a day for 7 consecutive days.", earned: false, pct: 86, xp: 150 },
    { title: "Flashcard Master", desc: "Mark 25 flashcards as Know It during revision.", earned: false, pct: 52, xp: 140 },
    { title: "Quest Champion", desc: "Complete 10 full topic-based learning quests.", earned: false, pct: 40, xp: 250 },
  ];

  function render(filter) {
    const list = BADGES.filter((b) => filter === "all" || (filter === "earned" ? b.earned : !b.earned));
    document.getElementById("achievements-grid").innerHTML = list
      .map(
        (b) => `<article class="badge-card ${b.earned ? "is-earned" : "is-locked"}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div class="badge-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="8" r="6"/><path d="M8.2 13.9L7 22l5-3 5 3-1.2-8.1"/></svg>
            </div>
            <span class="status-text ${b.earned ? "status-text--ok" : "status-text--med"}">${b.earned ? "Earned" : `${b.pct}%`}</span>
          </div>
          <h2 class="card-title">${b.title}</h2>
          <p class="text-muted" style="font-size:0.86rem;">${b.desc}</p>
          <div class="progress-track"><div class="progress-fill ${b.earned ? "progress-fill--success" : "progress-fill--yellow"}" style="width:${b.pct}%;"></div></div>
          <div class="meta-line tabular-nums">+${b.xp} XP reward</div>
        </article>`
      )
      .join("");
  }

  document.addEventListener("DOMContentLoaded", () => {
    render("all");
    document.querySelectorAll("[data-ach]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-ach]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        render(btn.getAttribute("data-ach"));
      });
    });
  });
})();
