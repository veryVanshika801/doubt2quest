/* DOUBT2QUEST — Interactive Knowledge Map (js/knowledge-map.js) */
(function () {
  "use strict";

  const MAPS = {
    Physics: [
      { title: "Kinematics", status: "mastered", score: "92%", prereq: "None", action: "Review flashcards" },
      { title: "Laws of Motion", status: "learning", score: "74%", prereq: "Kinematics", action: "Finish Newton Quest" },
      { title: "Work & Energy", status: "mastered", score: "86%", prereq: "Laws of Motion", action: "Keep sharp" },
      { title: "Momentum", status: "learning", score: "71%", prereq: "Kinematics", action: "Take 5-question quiz" },
      { title: "Rotational Dynamics", status: "weak", score: "51%", prereq: "Laws of Motion", action: "High-priority revision" },
      { title: "Angular Momentum", status: "locked", score: "—", prereq: "Rotational Dynamics >= 70%", action: "Complete prerequisite" },
    ],
    "Computer Science": [
      { title: "Arrays & Strings", status: "mastered", score: "90%", prereq: "None", action: "Mastered" },
      { title: "Stacks & Queues", status: "mastered", score: "85%", prereq: "Arrays", action: "Mastered" },
      { title: "Recursion", status: "learning", score: "68%", prereq: "Stacks", action: "Try Daily Quest" },
      { title: "Trees & Traversals", status: "weak", score: "54%", prereq: "Recursion", action: "Ask a Doubt" },
      { title: "Graphs (BFS / DFS)", status: "learning", score: "63%", prereq: "Stacks & Queues", action: "Open Quest" },
      { title: "Dynamic Programming", status: "locked", score: "—", prereq: "Recursion >= 75%", action: "Complete prerequisite" },
    ],
    Mathematics: [
      { title: "Functions & Graphs", status: "mastered", score: "94%", prereq: "None", action: "Mastered" },
      { title: "Limits & Continuity", status: "learning", score: "75%", prereq: "Functions", action: "Finish Quest" },
      { title: "Derivatives", status: "mastered", score: "83%", prereq: "Limits", action: "Mastered" },
      { title: "Definite Integrals", status: "weak", score: "58%", prereq: "Derivatives", action: "Revise today" },
      { title: "Applications of Calculus", status: "learning", score: "70%", prereq: "Derivatives", action: "Take quiz" },
      { title: "Differential Equations", status: "locked", score: "—", prereq: "Integrals >= 75%", action: "Complete prerequisite" },
    ],
  };

  function labelFor(st) {
    return { mastered: "Mastered", learning: "Learning", weak: "Weak Topic", locked: "Locked" }[st] || st;
  }

  function renderMap(subject) {
    const nodes = MAPS[subject];
    if (!nodes) return;
    const grid = document.getElementById("kmap-grid");
    const detail = document.getElementById("kmap-detail");
    if (!grid) return;

    grid.innerHTML = nodes
      .map(
        (n, i) => `<button type="button" class="kmap-node kmap-node--${n.status}" data-node="${i}">
          <div class="meta-line"><span>${labelFor(n.status)}</span><span>·</span><span class="tabular-nums">${n.score}</span></div>
          <div class="kmap-node__title">${n.title}</div>
        </button>`
      )
      .join("");

    const showNode = (n) => {
      detail.innerHTML = `
        <div class="meta-line"><span>${subject}</span><span>·</span><span>${labelFor(n.status)}</span></div>
        <h2 class="display-md" style="margin-top:0.35rem;">${n.title}</h2>
        <div class="stack-list" style="margin-top:1.1rem;">
          <div class="list-item"><div class="list-item__main"><div class="list-item__title">Quiz Accuracy</div><div class="list-item__meta">Demo data</div></div><strong class="tabular-nums">${n.score}</strong></div>
          <div class="list-item"><div class="list-item__main"><div class="list-item__title">Prerequisite</div><div class="list-item__meta">${n.prereq}</div></div></div>
          <div class="list-item"><div class="list-item__main"><div class="list-item__title">Recommended Next Step</div><div class="list-item__meta">${n.action}</div></div></div>
        </div>
        <div style="margin-top:1.1rem;display:flex;gap:0.6rem;flex-wrap:wrap;">
          <a href="doubt.html" class="btn btn--dark btn--sm">Ask a Doubt</a>
          <a href="quiz.html" class="btn btn--outline btn--sm">Practise Quiz</a>
        </div>`;
    };

    showNode(nodes[0]);
    grid.querySelectorAll("[data-node]").forEach((btn) => {
      btn.addEventListener("click", () => showNode(nodes[Number(btn.getAttribute("data-node"))]));
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderMap("Physics");
    document.querySelectorAll("[data-km-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-km-sub]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        renderMap(btn.getAttribute("data-km-sub"));
      });
    });
  });
})();
