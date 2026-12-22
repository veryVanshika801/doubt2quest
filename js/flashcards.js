/* DOUBT2QUEST — Interactive Flip Flashcards (js/flashcards.js) */
(function () {
  "use strict";

  const CARDS = [
    { id: 1, subject: "Biology", front: "What is the role of ATP synthase?", back: "Uses the proton gradient across the inner mitochondrial membrane to synthesize ATP from ADP and Pi." },
    { id: 2, subject: "Physics", front: "State Newton's Second Law of Motion.", back: "The net force acting on an object equals its mass multiplied by its acceleration (F = ma)." },
    { id: 3, subject: "Computer Science", front: "What is a base case in recursion?", back: "The stopping condition that terminates further recursive calls and prevents stack overflow." },
    { id: 4, subject: "Physics", front: "What distinguishes elastic from inelastic collisions?", back: "Kinetic energy is conserved in elastic collisions, whereas some converts to heat or sound in inelastic collisions." },
    { id: 5, subject: "Biology", front: "What occurs during the light-dependent reactions?", back: "Chlorophyll absorbs light to split water, releasing oxygen and producing ATP and NADPH." },
    { id: 6, subject: "Computer Science", front: "Why does binary search require sorted data?", back: "Sorted order lets you safely discard half of the remaining elements after comparing with the midpoint." },
  ];

  let subject = "All";
  let deck = CARDS.slice();
  let idx = 0;
  const known = new Set();
  const revise = new Set();
  const saved = new Set([1, 3]);

  function render({ resetFlip = true } = {}) {
    if (deck.length === 0) return;
    const c = deck[idx];
    const cardEl = document.getElementById("flashcard-card");
    if (resetFlip) cardEl.classList.remove("is-flipped");
    document.getElementById("fc-front-subject").textContent = c.subject;
    document.getElementById("fc-back-subject").textContent = c.subject;
    document.getElementById("fc-front-text").textContent = c.front;
    document.getElementById("fc-back-text").textContent = c.back;
    document.getElementById("fc-counter").textContent = `${idx + 1} / ${deck.length}`;
    document.getElementById("fc-stats").textContent = `${known.size} Known · ${revise.size} Need Revision`;

    const savedGrid = document.getElementById("fc-saved-grid");
    const savedCards = CARDS.filter((x) => saved.has(x.id));
    document.getElementById("fc-saved-count").textContent = `${savedCards.length} saved`;
    savedGrid.innerHTML = savedCards
      .map((sc) => `<div class="list-item" style="flex-direction:column;align-items:flex-start;"><div class="meta-line">${sc.subject}</div><div class="list-item__title">${sc.front}</div><div class="list-item__meta">${sc.back}</div></div>`)
      .join("");
  }

  document.addEventListener("DOMContentLoaded", () => {
    const card = document.getElementById("flashcard-card");
    if (!card) return;
    const flip = () => card.classList.toggle("is-flipped");
    card.addEventListener("click", flip);
    card.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); } });

    document.getElementById("fc-prev").addEventListener("click", () => { idx = (idx - 1 + deck.length) % deck.length; render(); });
    document.getElementById("fc-next").addEventListener("click", () => { idx = (idx + 1) % deck.length; render(); });
    document.getElementById("fc-know-btn").addEventListener("click", () => {
      const id = deck[idx].id; known.add(id); revise.delete(id);
      window.D2Q.showToast("Marked as Know It.", "success");
      idx = (idx + 1) % deck.length; render();
    });
    document.getElementById("fc-revise-btn").addEventListener("click", () => {
      const id = deck[idx].id; revise.add(id); known.delete(id);
      window.D2Q.showToast("Added to revision queue.", "info");
      idx = (idx + 1) % deck.length; render();
    });
    document.getElementById("fc-save-btn").addEventListener("click", () => {
      const id = deck[idx].id;
      if (saved.has(id)) { saved.delete(id); window.D2Q.showToast("Removed from saved deck.", "info"); }
      else { saved.add(id); window.D2Q.showToast("Saved to your deck.", "success"); }
      render({ resetFlip: false });
    });

    document.querySelectorAll("[data-fc-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-fc-sub]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        subject = btn.getAttribute("data-fc-sub");
        deck = subject === "All" ? CARDS.slice() : CARDS.filter((x) => x.subject === subject);
        idx = 0;
        render();
      });
    });

    render();
  });
})();
