/* DOUBT2QUEST — Dashboard Demo View (js/dashboard.js) */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const s = window.D2Q.getDemoStudent();
    const nameEl = document.getElementById("dash-student-name");
    if (nameEl) nameEl.textContent = s.full_name.split(/\s+/)[0] || "Student";

    const kpis = [
      { label: "Total XP", value: "1,240", sub: "Demo preview" },
      { label: "Current Level", value: "Lv 4", sub: "260 XP to Lv 5" },
      { label: "Learning Streak", value: "6 days", sub: "Personal best: 11" },
      { label: "Doubts Solved", value: "18", sub: "4 this week" },
      { label: "Quizzes Completed", value: "9", sub: "2 this week" },
      { label: "Avg Quiz Score", value: "82%", sub: "+6% vs last week" },
    ];
    const kpiGrid = document.getElementById("dash-kpi-grid");
    if (kpiGrid) {
      kpiGrid.innerHTML = kpis
        .map(
          (k) => `<div class="kpi-card"><div class="kpi-card__label">${k.label}</div><div class="kpi-card__value">${k.value}</div><div class="kpi-card__sub">${k.sub}</div></div>`
        )
        .join("");
    }

    const continueItems = [
      { title: "Limits & Continuity Explorer", meta: "Mathematics · 3 of 4 steps", pct: 75, href: "quest.html" },
      { title: "Newton's Laws in Motion", meta: "Physics · 2 of 5 steps", pct: 40, href: "quest.html" },
      { title: "Recursion & Call Stack Mastery", meta: "Computer Science · 1 of 4 steps", pct: 25, href: "daily-quest.html" },
    ];
    const cList = document.getElementById("dash-continue-list");
    if (cList) {
      cList.innerHTML = continueItems
        .map(
          (i) => `<div class="list-item"><div class="list-item__main"><div class="list-item__title">${i.title}</div><div class="list-item__meta">${i.meta}</div><div class="progress-track" style="margin-top:0.5rem;"><div class="progress-fill progress-fill--yellow" style="width:${i.pct}%;"></div></div></div><a href="${i.href}" class="btn btn--outline btn--sm">Resume</a></div>`
        )
        .join("");
    }

    const week = [
      { day: "Mon", min: 35 },
      { day: "Tue", min: 52 },
      { day: "Wed", min: 28 },
      { day: "Thu", min: 64 },
      { day: "Fri", min: 48 },
      { day: "Sat", min: 76, peak: true },
      { day: "Sun", min: 40 },
    ];
    const maxMin = 80;
    const chart = document.getElementById("dash-weekly-chart");
    if (chart) {
      chart.innerHTML = week
        .map(
          (w) => `<div class="bar-col${w.peak ? " is-peak" : ""}"><span class="bar-col__value">${w.min}m</span><div class="bar-col__track"><div class="bar-col__fill" style="height:${Math.round((w.min / maxMin) * 100)}%;"></div></div><span class="bar-col__label">${w.day}</span></div>`
        )
        .join("");
    }

    const revisions = [
      { title: "Organic Isomerism", meta: "Quiz avg 51% · 6 days ago", pri: "High", cls: "status-text--high" },
      { title: "Definite Integrals", meta: "Quiz avg 64% · 4 days ago", pri: "Medium", cls: "status-text--med" },
      { title: "SQL Joins", meta: "Quiz avg 78% · 3 days ago", pri: "Low", cls: "status-text--ok" },
    ];
    const rList = document.getElementById("dash-revision-list");
    if (rList) {
      rList.innerHTML = revisions
        .map(
          (r) => `<div class="list-item"><div class="list-item__main"><div class="list-item__title">${r.title}</div><div class="list-item__meta">${r.meta}</div></div><span class="status-text ${r.cls}">${r.pri}</span></div>`
        )
        .join("");
    }

    const doubts = [
      { title: "Why do buffer solutions resist pH change?", meta: "Chemistry · 2h ago" },
      { title: "Difference between stack and heap memory", meta: "Computer Science · Yesterday" },
      { title: "When is L'Hôpital's rule valid?", meta: "Mathematics · 2 days ago" },
    ];
    const dList = document.getElementById("dash-doubts-list");
    if (dList) {
      dList.innerHTML = doubts
        .map((d) => `<div class="list-item"><div class="list-item__main"><div class="list-item__title">${d.title}</div><div class="list-item__meta">${d.meta}</div></div></div>`)
        .join("");
    }

    const badges = [
      { title: "First Doubt Solved", meta: "Earned badge", st: "Unlocked", cls: "status-text--ok" },
      { title: "Quiz Explorer", meta: "5 quizzes completed", st: "Unlocked", cls: "status-text--ok" },
      { title: "Seven-Day Streak", meta: "6 / 7 days active", st: "1 day left", cls: "status-text--med" },
    ];
    const bList = document.getElementById("dash-badges-list");
    if (bList) {
      bList.innerHTML = badges
        .map((b) => `<div class="list-item"><div class="list-item__main"><div class="list-item__title">${b.title}</div><div class="list-item__meta">${b.meta}</div></div><span class="status-text ${b.cls}">${b.st}</span></div>`)
        .join("");
    }

    const tasks = [
      { title: "Practise 5 Integration Problems", meta: "Today · 45 min · High" },
      { title: "Revise Rotational Dynamics notes", meta: "Tomorrow · 30 min · Medium" },
      { title: "Upload OS Lecture 6 PDF", meta: "Wed · 20 min · Low" },
    ];
    const tList = document.getElementById("dash-tasks-list");
    if (tList) {
      tList.innerHTML = tasks
        .map((t) => `<div class="list-item"><div class="list-item__main"><div class="list-item__title">${t.title}</div><div class="list-item__meta">${t.meta}</div></div></div>`)
        .join("");
    }
  });
})();
