/* DOUBT2QUEST — AI Doubt Solver (js/doubt.js) */
(function () {
  "use strict";

  const SAMPLE_DOUBTS = [
    {
      question: "Why do buffer solutions resist sudden changes in pH?",
      subject: "Chemistry",
      difficulty: "Intermediate",
      time: "Demo sample",
      parts: {
        simple: "A buffer solution contains both a weak acid and its conjugate base, so it can neutralize small amounts of added acid or base.",
        breakdown: "Adding H+ pushes the conjugate base to absorb it; adding OH- pushes the weak acid to neutralize it.",
        steps: "1. Identify weak acid (HA) and salt (A-).\n2. When H+ is added: A- + H+ → HA.\n3. When OH- is added: HA + OH- → A- + H2O.",
        example: "Human blood uses the carbonic acid–bicarbonate buffer system to stay near pH 7.4.",
        points: "Works best when [A-] ≈ [HA]; limited by buffer capacity; described by the Henderson–Hasselbalch equation.",
        summary: "Buffers act like chemical shock absorbers that trade strong acids or bases for weak ones.",
        practice: "Calculate the pH of a buffer where [HA] = [A-] and pKa = 4.76.",
      },
    },
    {
      question: "What is the difference between stack and heap memory?",
      subject: "Computer Science",
      difficulty: "Beginner",
      time: "Demo sample",
      parts: {
        simple: "The stack stores short-lived function calls in strict LIFO order, while the heap stores dynamically allocated data.",
        breakdown: "Stack allocation is fast and automatic; heap allocation is flexible and persists until freed or garbage-collected.",
        steps: "1. Function call pushes a stack frame.\n2. Objects created dynamically live on the heap.\n3. Returning pops the stack frame automatically.",
        example: "Local integer variables sit on the stack; a resizing list created at runtime stores its items on the heap.",
        points: "Stack overflows happen on infinite recursion; heap leaks happen when unused references stay alive.",
        summary: "Use stack concepts for call order and scope, and heap concepts for flexible object lifetimes.",
        practice: "Trace what happens to the call stack during factorial(3).",
      },
    },
  ];

  function renderExplanation(item) {
    const res = document.getElementById("doubt-result");
    const grid = document.getElementById("doubt-explain-grid");
    const title = document.getElementById("doubt-result-title");
    if (!res || !grid) return;

    title.textContent = `${item.subject} · ${item.difficulty}`;
    const p = item.parts;
    const esc = window.D2Q.escapeHtml;
    grid.innerHTML = `
      <div class="explain-block explain-block--full"><h4>1. Simple Explanation</h4><p>${esc(p.simple)}</p></div>
      <div class="explain-block"><h4>2. Concept Breakdown</h4><p>${esc(p.breakdown)}</p></div>
      <div class="explain-block"><h4>3. Step-by-Step Explanation</h4><p style="white-space:pre-line;">${esc(p.steps)}</p></div>
      <div class="explain-block"><h4>4. Real-Life Example</h4><p>${esc(p.example)}</p></div>
      <div class="explain-block"><h4>5. Important Points</h4><p>${esc(p.points)}</p></div>
      <div class="explain-block"><h4>6. Short Summary</h4><p>${esc(p.summary)}</p></div>
      <div class="explain-block"><h4>7. Practice Question</h4><p>${esc(p.practice)}</p></div>
    `;
    res.hidden = false;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const prevList = document.getElementById("previous-doubts-list");
    if (prevList) {
      prevList.innerHTML = SAMPLE_DOUBTS.map(
        (d, idx) => `<button type="button" class="list-item" style="width:100%;text-align:left;" data-load-doubt="${idx}"><div class="list-item__main"><div class="list-item__title">${window.D2Q.escapeHtml(d.question)}</div><div class="list-item__meta">${d.subject} · ${d.difficulty} · ${d.time}</div></div></button>`
      ).join("");
      prevList.querySelectorAll("[data-load-doubt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          renderExplanation(SAMPLE_DOUBTS[Number(btn.getAttribute("data-load-doubt"))]);
          window.D2Q.showToast("Loaded sample explanation preview.", "info");
        });
      });
    }

    const sampleBtn = document.getElementById("doubt-sample-btn");
    if (sampleBtn) {
      sampleBtn.addEventListener("click", () => renderExplanation(SAMPLE_DOUBTS[0]));
    }

    const form = document.getElementById("doubt-form");
    const errEl = document.getElementById("doubt-error");
    const alertBox = document.getElementById("doubt-alert");
    const alertText = document.getElementById("doubt-alert-text");

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const question = document.getElementById("doubt-question").value.trim();
        const subject = document.getElementById("doubt-subject").value;
        const difficulty = document.getElementById("doubt-difficulty").value;
        if (question.length < 5) {
          errEl.textContent = "Please enter a clear question (at least 5 characters).";
          return;
        }
        errEl.textContent = "";
        alertBox.hidden = true;
        const submitBtn = form.querySelector('[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;
        try {
          const data = await window.D2Q.apiFetch("/api/doubts/", {
            method: "POST",
            timeoutMs: 45000,
            body: JSON.stringify({ question, subject, difficulty }),
          });
          window.D2Q.showToast("Explanation received from FastAPI.", "success");
          if (data && data.explanation) {
            renderExplanation({ question, subject, difficulty, parts: data.explanation });
          }
        } catch (err) {
          alertText.textContent = `${err.message} (Live Gemini explanations activate in Phase 5—click "Load Sample Layout" to preview the 7-part structure.)`;
          alertBox.hidden = false;
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    }

    document.querySelectorAll("[data-convert]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const type = btn.getAttribute("data-convert");
        const labels = {
          quiz: "Quiz conversion endpoint connects in Phase 6.",
          flashcards: "Flashcard generation endpoint connects in Phase 6.",
          quest: "Quest creation endpoint connects in Phase 6.",
          save: "Saved explanation endpoint connects in Phase 5.",
        };
        window.D2Q.showToast(labels[type] || "Action queued.", "info");
      });
    });

    const fForm = document.getElementById("followup-form");
    if (fForm) {
      fForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = document.getElementById("followup-input");
        const val = input.value.trim();
        if (!val) return;
        const thread = document.getElementById("followup-thread");
        const item = document.createElement("div");
        item.className = "list-item";
        item.innerHTML = `<div class="list-item__main"><div class="list-item__title">${window.D2Q.escapeHtml(val)}</div><div class="list-item__meta">Follow-up queued · Requires FastAPI + Gemini backend (Phase 5)</div></div>`;
        thread.appendChild(item);
        input.value = "";
      });
    }
  });
})();
