/* DOUBT2QUEST — Personal Learning Library (js/library.js) */
(function () {
  "use strict";

  const ITEMS = [
    { type: "Doubt", title: "Why do buffer solutions resist pH change?", subject: "Chemistry", date: "Saved 2h ago", href: "doubt.html" },
    { type: "Explanation", title: "Stack vs Heap Memory Breakdown", subject: "Computer Science", date: "Yesterday", href: "doubt.html" },
    { type: "Flashcard", title: "ATP Synthase Role Card", subject: "Biology", date: "2 days ago", href: "flashcards.html" },
    { type: "PDF", title: "Thermodynamics_Lecture_04.pdf", subject: "Physics", date: "3 days ago", href: "pdf-learning.html" },
    { type: "Bookmark", title: "Recursion & Call Stack Mastery Quest", subject: "Computer Science", date: "4 days ago", href: "quest.html" },
    { type: "PDF", title: "Data_Structures_Notes_Week3.pdf", subject: "Computer Science", date: "Last week", href: "pdf-learning.html" },
  ];

  let filterType = "All";
  let query = "";

  function render() {
    const filtered = ITEMS.filter(
      (i) =>
        (filterType === "All" || i.type === filterType) &&
        (!query || i.title.toLowerCase().includes(query) || i.subject.toLowerCase().includes(query))
    );
    const grid = document.getElementById("library-grid");
    if (filtered.length === 0) {
      grid.innerHTML = `<div class="surface-card" style="grid-column:1/-1;text-align:center;"><p class="text-muted">No saved items match your search.</p></div>`;
      return;
    }
    grid.innerHTML = filtered
      .map(
        (i) => `<article class="surface-card" style="display:flex;flex-direction:column;gap:0.65rem;">
          <div class="meta-line"><span>${i.type}</span><span>·</span><span>${i.subject}</span></div>
          <h2 class="card-title">${i.title}</h2>
          <div class="meta-line" style="margin-top:auto;justify-content:space-between;padding-top:0.5rem;">
            <span>${i.date}</span>
            <a href="${i.href}" class="card-link">Open</a>
          </div>
        </article>`
      )
      .join("");
  }

  document.addEventListener("DOMContentLoaded", () => {
    render();
    document.querySelectorAll("[data-lib]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-lib]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        filterType = btn.getAttribute("data-lib");
        render();
      });
    });
    document.getElementById("lib-search").addEventListener("input", (e) => {
      query = e.target.value.trim().toLowerCase();
      render();
    });
  });
})();
