/* DOUBT2QUEST — Learning Analytics (js/analytics.js) */
(function () {
  "use strict";

  const DATA = {
    week: {
      sub: "Minutes studied per day (demo)",
      kpis: [
        { label: "Total Study Time", value: "5h 43m", sub: "+14% vs prior week" },
        { label: "Average Quiz Score", value: "82%", sub: "9 quizzes total" },
        { label: "Doubts Solved", value: "6", sub: "This week" },
        { label: "Current Streak", value: "6 days", sub: "Active" },
      ],
      bars: [
        { l: "Mon", v: 35 }, { l: "Tue", v: 52 }, { l: "Wed", v: 28 }, { l: "Thu", v: 64 }, { l: "Fri", v: 48 }, { l: "Sat", v: 76, peak: true }, { l: "Sun", v: 40 },
      ],
      max: 80,
      unit: "m",
    },
    month: {
      sub: "Total hours per week (demo)",
      kpis: [
        { label: "Total Study Time", value: "21h 10m", sub: "Current month" },
        { label: "Average Quiz Score", value: "79%", sub: "+7% improvement" },
        { label: "Doubts Solved", value: "18", sub: "Across 4 subjects" },
        { label: "Quests Completed", value: "4", sub: "+650 XP earned" },
      ],
      bars: [
        { l: "Wk 1", v: 4 }, { l: "Wk 2", v: 5 }, { l: "Wk 3", v: 6, peak: true }, { l: "Wk 4", v: 5 }, { l: "Avg", v: 5 }, { l: "Goal", v: 6 }, { l: "Best", v: 7 },
      ],
      max: 8,
      unit: "h",
    },
  };

  const TOPICS = [
    { name: "Kinematics", score: 92, cls: "progress-fill--success" },
    { name: "Arrays & Stacks", score: 85, cls: "progress-fill--success" },
    { name: "Definite Integrals", score: 64, cls: "progress-fill--orange" },
    { name: "Rotational Dynamics", score: 51, cls: "progress-fill--danger" },
  ];

  function render(range) {
    const d = DATA[range];
    document.getElementById("analytics-chart-sub").textContent = d.sub;
    document.getElementById("analytics-kpis").innerHTML = d.kpis
      .map((k) => `<div class="kpi-card"><div class="kpi-card__label">${k.label}</div><div class="kpi-card__value">${k.value}</div><div class="kpi-card__sub">${k.sub}</div></div>`)
      .join("");
    document.getElementById("analytics-bar-chart").innerHTML = d.bars
      .map((b) => `<div class="bar-col${b.peak ? " is-peak" : ""}"><span class="bar-col__value">${b.v}${d.unit}</span><div class="bar-col__track"><div class="bar-col__fill" style="height:${Math.round((b.v / d.max) * 100)}%;"></div></div><span class="bar-col__label">${b.l}</span></div>`)
      .join("");
    document.getElementById("analytics-topic-list").innerHTML = TOPICS
      .map((t) => `<div class="list-item" style="flex-direction:column;align-items:stretch;gap:0.4rem;"><div style="display:flex;justify-content:space-between;"><strong style="font-size:0.9rem;">${t.name}</strong><span class="tabular-nums" style="font-weight:700;">${t.score}%</span></div><div class="progress-track"><div class="progress-fill ${t.cls}" style="width:${t.score}%;"></div></div></div>`)
      .join("");
  }

  document.addEventListener("DOMContentLoaded", () => {
    render("week");
    document.querySelectorAll("[data-range]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-range]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        render(btn.getAttribute("data-range"));
      });
    });
  });
})();
