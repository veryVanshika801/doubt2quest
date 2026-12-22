/* DOUBT2QUEST — Confidence Tracker (js/confidence.js) */
(function () {
  "use strict";

  const LABELS = ["", "Not confident", "Slightly confident", "Moderately confident", "Confident", "Very confident"];
  const TOPICS = [
    { id: 1, title: "Rotational Dynamics", subject: "Physics", conf: 4, quiz: 51 },
    { id: 2, title: "Definite Integrals", subject: "Mathematics", conf: 3, quiz: 64 },
    { id: 3, title: "Recursion & Call Stack", subject: "Computer Science", conf: 2, quiz: 68 },
    { id: 4, title: "Kinematics", subject: "Physics", conf: 5, quiz: 92 },
    { id: 5, title: "Organic Isomerism", subject: "Chemistry", conf: 1, quiz: 51 },
  ];

  function gapBadge(conf, quiz) {
    const confPct = conf * 20;
    const diff = confPct - quiz;
    if (diff >= 20) return { text: "Overconfidence gap — revise soon", cls: "status-text--high" };
    if (diff <= -20) return { text: "Stronger than you think", cls: "status-text--ok" };
    return { text: "Aligned with quiz score", cls: "status-text--info" };
  }

  function render() {
    const list = document.getElementById("confidence-list");
    if (!list) return;
    list.innerHTML = TOPICS.map((t) => {
      const gap = gapBadge(t.conf, t.quiz);
      return `<section class="surface-card">
        <div class="card-head" style="margin-bottom:0.6rem;">
          <div>
            <h2 class="card-title">${t.title}</h2>
            <div class="meta-line"><span>${t.subject}</span><span>·</span><span>Quiz avg: <strong class="tabular-nums">${t.quiz}%</strong></span></div>
          </div>
          <span class="status-text ${gap.cls}">${gap.text}</span>
        </div>
        <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;margin-top:0.5rem;">
          <input type="range" min="1" max="5" value="${t.conf}" class="conf-range" style="flex:1;min-width:180px;" data-conf-id="${t.id}" aria-label="Confidence for ${t.title}" />
          <strong style="min-width:155px;font-size:0.86rem;">${t.conf}/5 · ${LABELS[t.conf]}</strong>
        </div>
        <div class="grid-2" style="margin-top:0.85rem;gap:0.85rem;">
          <div><div class="meta-line" style="margin-bottom:0.25rem;">Confidence (${t.conf * 20}%)</div><div class="progress-track"><div class="progress-fill progress-fill--yellow" style="width:${t.conf * 20}%;"></div></div></div>
          <div><div class="meta-line" style="margin-bottom:0.25rem;">Quiz Performance (${t.quiz}%)</div><div class="progress-track"><div class="progress-fill" style="width:${t.quiz}%;"></div></div></div>
        </div>
      </section>`;
    }).join("");

    list.querySelectorAll("[data-conf-id]").forEach((slider) => {
      slider.addEventListener("change", () => {
        const item = TOPICS.find((x) => x.id === Number(slider.getAttribute("data-conf-id")));
        if (!item) return;
        item.conf = Number(slider.value);
        render();
        const again = list.querySelector(`[data-conf-id="${item.id}"]`);
        if (again) again.focus();
      });
    });
  }

  document.addEventListener("DOMContentLoaded", render);
})();
