/* DOUBT2QUEST — Interactive Quiz Runner (js/quiz.js) */
(function () {
  "use strict";

  const BANK = [
    { type: "mcq", q: "Which data structure operates in Last-In, First-Out (LIFO) order?", options: ["Queue", "Stack", "Linked List", "Hash Map"], ans: 1, exp: "A stack pushes and pops elements from the top, making the newest item leave first." },
    { type: "tf", q: "True or False: Every recursive function must define a base case to prevent infinite recursion.", options: ["True", "False"], ans: 0, exp: "Without a reachable base case, recursive calls continue until the call stack overflows." },
    { type: "mcq", q: "What is the time complexity of binary search on a sorted array of n items?", options: ["O(1)", "O(n)", "O(log n)", "O(n log n)"], ans: 2, exp: "Binary search halves the search range at every step." },
    { type: "tf", q: "True or False: A queue removes items from the same end where they are inserted.", options: ["True", "False"], ans: 1, exp: "Queues follow FIFO order: items enter at the rear and leave from the front." },
    { type: "short", q: "Short Answer: What keyword defines a function in Python?", answerText: "def", exp: "Python functions are declared using the 'def' keyword." },
  ];

  let questions = [];
  let answers = {};
  let current = 0;
  let timerId = null;
  let secsLeft = 300;

  function formatTime(s) {
    const m = String(Math.floor(s / 60)).padStart(2, "0");
    const r = String(s % 60).padStart(2, "0");
    return `${m}:${r}`;
  }

  function renderQuestion() {
    const q = questions[current];
    document.getElementById("quiz-progress-label").textContent = `Question ${current + 1} of ${questions.length}`;
    document.getElementById("quiz-question-text").textContent = q.q;

    const dots = document.getElementById("quiz-dots");
    dots.innerHTML = questions
      .map((_, i) => `<button type="button" class="quiz-q-dot${i === current ? " is-current" : answers[i] !== undefined && answers[i] !== "" ? " is-answered" : ""}" data-qdot="${i}">${i + 1}</button>`)
      .join("");
    dots.querySelectorAll("[data-qdot]").forEach((btn) => {
      btn.addEventListener("click", () => { current = Number(btn.getAttribute("data-qdot")); renderQuestion(); });
    });

    const area = document.getElementById("quiz-options-area");
    if (q.type === "short") {
      area.innerHTML = `<input type="text" class="form-input" id="short-ans-input" placeholder="Type your short answer..." value="${window.D2Q.escapeHtml(answers[current] || "")}" />`;
      document.getElementById("short-ans-input").addEventListener("input", (e) => { answers[current] = e.target.value; });
    } else {
      area.innerHTML = q.options
        .map((opt, idx) => `<button type="button" class="quiz-option${answers[current] === idx ? " is-selected" : ""}" data-opt="${idx}"><strong>${String.fromCharCode(65 + idx)}.</strong><span>${opt}</span></button>`)
        .join("");
      area.querySelectorAll("[data-opt]").forEach((btn) => {
        btn.addEventListener("click", () => { answers[current] = Number(btn.getAttribute("data-opt")); renderQuestion(); });
      });
    }

    document.getElementById("quiz-prev-btn").disabled = current === 0;
    document.getElementById("quiz-next-btn").disabled = current === questions.length - 1;
  }

  function finishQuiz() {
    window.clearInterval(timerId);
    let score = 0;
    const review = questions.map((q, i) => {
      const userAns = answers[i];
      const ok = q.type === "short"
        ? String(userAns || "").trim().toLowerCase() === q.answerText.toLowerCase()
        : userAns === q.ans;
      if (ok) score += 1;
      return `<div class="list-item" style="align-items:flex-start;"><div class="list-item__main"><div class="list-item__title">${i + 1}. ${q.q}</div><div class="list-item__meta" style="margin-top:0.25rem;">${q.exp}</div></div><span class="status-text ${ok ? "status-text--ok" : "status-text--high"}">${ok ? "Correct" : "Review"}</span></div>`;
    });

    document.getElementById("quiz-runner-panel").hidden = true;
    document.getElementById("quiz-results-panel").hidden = false;
    document.getElementById("quiz-score-heading").textContent = `You scored ${score} / ${questions.length} (${Math.round((score / questions.length) * 100)}%)`;
    document.getElementById("quiz-review-list").innerHTML = review.join("");
    window.D2Q.showToast("Quiz scored locally (history saves in Phase 6).", "success");
  }

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("quiz-create-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const count = Number(document.getElementById("quiz-count").value);
      const subject = document.getElementById("quiz-subject").value;
      questions = BANK.slice(0, count);
      answers = {};
      current = 0;
      secsLeft = count * 60;
      document.getElementById("quiz-meta-label").textContent = `${subject} · Demo set (sample CS questions)`;
      document.getElementById("quiz-setup-panel").hidden = true;
      document.getElementById("quiz-results-panel").hidden = true;
      document.getElementById("quiz-runner-panel").hidden = false;
      document.getElementById("quiz-timer").textContent = formatTime(secsLeft);
      window.clearInterval(timerId);
      timerId = window.setInterval(() => {
        secsLeft -= 1;
        document.getElementById("quiz-timer").textContent = formatTime(Math.max(0, secsLeft));
        if (secsLeft <= 0) finishQuiz();
      }, 1000);
      renderQuestion();
    });

    document.getElementById("quiz-prev-btn").addEventListener("click", () => { if (current > 0) { current -= 1; renderQuestion(); } });
    document.getElementById("quiz-next-btn").addEventListener("click", () => { if (current < questions.length - 1) { current += 1; renderQuestion(); } });
    document.getElementById("quiz-submit-btn").addEventListener("click", () => {
      const blank = questions.filter((_, i) => answers[i] === undefined || answers[i] === "").length;
      if (blank && !window.confirm(`${blank} question(s) unanswered. Submit anyway?`)) return;
      finishQuiz();
    });
    document.getElementById("quiz-retake-btn").addEventListener("click", () => {
      document.getElementById("quiz-results-panel").hidden = true;
      document.getElementById("quiz-setup-panel").hidden = false;
    });
  });
})();
