/* DOUBT2QUEST — Personalised Revision Queue (js/revision.js) */
(function () {
  "use strict";

  const ITEMS = [
    { id: 1, title: "Organic Isomerism", subject: "Chemistry", priority: "High", reason: "Quiz avg 51% · 3 repeated doubts · 6 days since review", done: false },
    { id: 2, title: "Rotational Dynamics", subject: "Physics", priority: "High", reason: "Confidence 4/5 vs Quiz 51% gap flagged", done: false },
    { id: 3, title: "Definite Integrals", subject: "Mathematics", priority: "Medium", reason: "Quiz avg 64% · 4 days since review", done: false },
    { id: 4, title: "Recursion Base Cases", subject: "Computer Science", priority: "Medium", reason: "2 missed quiz questions", done: false },
    { id: 5, title: "SQL Joins", subject: "Computer Science", priority: "Low", reason: "Completed review earlier today", done: true },
  ];

  function render() {
    const active = ITEMS.filter((i) => !i.done);
    const done = ITEMS.filter((i) => i.done);

    document.getElementById("rev-high-count").textContent = active.filter((i) => i.priority === "High").length;
    document.getElementById("rev-med-count").textContent = active.filter((i) => i.priority === "Medium").length;
    document.getElementById("rev-done-count").textContent = done.length;
    document.getElementById("rev-pct").textContent = `${Math.round((done.length / ITEMS.length) * 100)}%`;

    document.getElementById("revision-active-list").innerHTML = active.length
      ? active
          .map(
            (i) => `<div class="list-item"><div class="list-item__main"><div class="list-item__title">${i.title} <span class="status-text ${{ High: "status-text--high", Medium: "status-text--med", Low: "status-text--ok" }[i.priority] || "status-text--med"}">· ${i.priority}</span></div><div class="list-item__meta">${i.subject} · ${i.reason}</div></div><button type="button" class="btn btn--outline btn--sm" data-rev-toggle="${i.id}">Mark Done</button></div>`
          )
          .join("")
      : `<div class="list-item"><div class="list-item__main"><div class="list-item__title">All recommended revisions completed!</div></div></div>`;

    document.getElementById("revision-done-list").innerHTML = done.length
      ? done
          .map(
            (i) => `<div class="list-item"><div class="list-item__main"><div class="list-item__title">${i.title}</div><div class="list-item__meta">${i.subject}</div></div><button type="button" class="btn btn--ghost btn--sm" data-rev-toggle="${i.id}">Undo</button></div>`
          )
          .join("")
      : `<div class="list-item"><div class="list-item__main"><div class="list-item__meta">Nothing marked completed yet.</div></div></div>`;

    document.querySelectorAll("[data-rev-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = ITEMS.find((x) => x.id === Number(btn.getAttribute("data-rev-toggle")));
        if (!item) return;
        item.done = !item.done;
        window.D2Q.showToast(item.done ? "Revision marked complete." : "Moved back to queue.", "success");
        render();
      });
    });
  }

  document.addEventListener("DOMContentLoaded", render);
})();
