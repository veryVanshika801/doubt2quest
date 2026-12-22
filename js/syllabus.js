/* DOUBT2QUEST — Syllabus Tracker (js/syllabus.js) */
(function () {
  "use strict";

  const DATA = {
    "Computer Science": [
      { title: "Chapter 1: Foundations & Complexity", topics: [{ name: "Big-O Notation", done: true }, { name: "Time vs Space Trade-offs", done: true }] },
      { title: "Chapter 2: Linear Data Structures", topics: [{ name: "Arrays & Strings", done: true }, { name: "Stacks & Queues", done: true }, { name: "Linked Lists", done: false }] },
      { title: "Chapter 3: Recursion & Trees", topics: [{ name: "Base Case & Call Stack", done: true }, { name: "Binary Tree Traversals", done: false }, { name: "Binary Search Trees", done: false }] },
    ],
    Physics: [
      { title: "Chapter 1: Kinematics", topics: [{ name: "1D Equations of Motion", done: true }, { name: "Projectile Motion", done: true }] },
      { title: "Chapter 2: Laws of Motion", topics: [{ name: "Free-Body Diagrams", done: true }, { name: "Friction & Inclines", done: false }] },
      { title: "Chapter 3: Rotational Dynamics", topics: [{ name: "Torque & Equilibrium", done: false }, { name: "Moment of Inertia", done: false }] },
    ],
    Mathematics: [
      { title: "Chapter 1: Limits & Continuity", topics: [{ name: "One-Sided Limits", done: true }, { name: "Continuity Rules", done: true }] },
      { title: "Chapter 2: Differentiation", topics: [{ name: "Chain & Product Rules", done: true }, { name: "Implicit Differentiation", done: false }] },
      { title: "Chapter 3: Integration", topics: [{ name: "Indefinite Integrals", done: false }, { name: "Definite Integrals", done: false }] },
    ],
  };

  let subject = "Computer Science";
  const collapsed = new Set();

  function render() {
    const chapters = DATA[subject];
    const allTopics = chapters.flatMap((c) => c.topics);
    const done = allTopics.filter((t) => t.done).length;
    const pct = Math.round((done / allTopics.length) * 100);

    document.getElementById("syllabus-summary-title").textContent = `${subject} — ${done} of ${allTopics.length} topics completed`;
    document.getElementById("syllabus-summary-pct").textContent = `${pct}% complete`;
    document.getElementById("syllabus-summary-bar").style.width = `${pct}%`;

    const wrap = document.getElementById("syllabus-chapters");
    wrap.innerHTML = chapters
      .map((ch, ci) => {
        const chDone = ch.topics.filter((t) => t.done).length;
        return `<div class="syllabus-chapter">
          <button type="button" class="syllabus-chapter__btn" data-ch-toggle="${ci}" aria-expanded="${!collapsed.has(ci)}">
            <span>${ch.title}</span>
            <span class="meta-line tabular-nums">${chDone}/${ch.topics.length} done</span>
          </button>
          <div class="syllabus-topics" id="syl-body-${ci}"${collapsed.has(ci) ? " hidden" : ""}>
            ${ch.topics
              .map(
                (t, ti) => `<label class="checkbox-label" style="padding:0.45rem 0;border-bottom:1px solid rgba(25,25,25,0.05);">
                  <input type="checkbox" ${t.done ? "checked" : ""} data-syl-ch="${ci}" data-syl-t="${ti}" />
                  <span style="${t.done ? "text-decoration:line-through;color:var(--color-muted);" : ""}">${t.name}</span>
                </label>`
              )
              .join("")}
          </div>
        </div>`;
      })
      .join("");

    wrap.querySelectorAll("[data-ch-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ci = Number(btn.getAttribute("data-ch-toggle"));
        if (collapsed.has(ci)) collapsed.delete(ci);
        else collapsed.add(ci);
        render();
      });
    });

    wrap.querySelectorAll("[data-syl-ch]").forEach((cb) => {
      cb.addEventListener("change", () => {
        chapters[Number(cb.getAttribute("data-syl-ch"))].topics[Number(cb.getAttribute("data-syl-t"))].done = cb.checked;
        render();
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    render();
    document.querySelectorAll("[data-syl-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-syl-sub]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        subject = btn.getAttribute("data-syl-sub");
        collapsed.clear();
        render();
      });
    });
  });
})();
