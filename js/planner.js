/* DOUBT2QUEST — Study Planner (js/planner.js) */
(function () {
  "use strict";

  const STORAGE_KEY = "d2q_demo_tasks";
  const DEFAULT_TASKS = [
    { id: 1, title: "Practise Definite Integrals", subject: "Mathematics", date: "Mon", priority: "High", duration: 45, done: false },
    { id: 2, title: "Revise Rotational Dynamics", subject: "Physics", date: "Tue", priority: "High", duration: 40, done: false },
    { id: 3, title: "Upload OS Lecture 6 PDF", subject: "Computer Science", date: "Wed", priority: "Low", duration: 20, done: true },
    { id: 4, title: "Buffer Solutions Flashcards", subject: "Chemistry", date: "Thu", priority: "Medium", duration: 30, done: false },
  ];

  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  function loadTasks() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : DEFAULT_TASKS.map((t) => ({ ...t }));
    } catch {
      return DEFAULT_TASKS.map((t) => ({ ...t }));
    }
  }
  let tasks = loadTasks();

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function renderCalendar() {
    const grid = document.getElementById("planner-calendar");
    const now = new Date();
    const todayIdx = (now.getDay() + 6) % 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - todayIdx);
    grid.innerHTML = DAYS.map((day, idx) => {
      const cell = new Date(monday);
      cell.setDate(monday.getDate() + idx);
      const cellISO = window.D2Q.localDateISO(cell);
      // Weekday-name tasks repeat weekly; dated tasks appear only in their own week.
      const dayTasks = tasks.filter((t) => t.date === day || t.date === cellISO);
      return `<div class="calendar-day${idx === todayIdx ? " is-today" : ""}">
        <div class="calendar-day__num">${day}</div>
        ${dayTasks.map((t) => `<div class="calendar-chip" title="${window.D2Q.escapeHtml(t.title)}">${t.done ? "✓ " : ""}${window.D2Q.escapeHtml(t.title)}</div>`).join("")}
      </div>`;
    }).join("");
  }

  function renderList() {
    document.getElementById("planner-task-count").textContent = `${tasks.length} tasks`;
    const list = document.getElementById("planner-task-list");
    list.innerHTML = tasks
      .map(
        (t) => `<div class="list-item"><div class="list-item__main"><div class="list-item__title" style="${t.done ? "text-decoration:line-through;opacity:0.6;" : ""}">${window.D2Q.escapeHtml(t.title)}</div><div class="list-item__meta">${t.subject} · ${t.date} · ${t.duration} min · ${t.priority} priority</div></div><button type="button" class="btn ${t.done ? "btn--ghost" : "btn--outline"} btn--sm" data-task-toggle="${t.id}">${t.done ? "Undo" : "Complete"}</button></div>`
      )
      .join("");
    list.querySelectorAll("[data-task-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const task = tasks.find((x) => x.id === Number(btn.getAttribute("data-task-toggle")));
        if (!task) return;
        task.done = !task.done;
        save();
        render();
      });
    });
  }

  function render() {
    renderCalendar();
    renderList();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const dateInput = document.getElementById("task-date");
    if (dateInput) dateInput.value = window.D2Q.localDateISO();

    document.querySelectorAll("[data-pview]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-pview]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        const view = btn.getAttribute("data-pview");
        document.getElementById("planner-week-view").hidden = view !== "week";
        document.getElementById("planner-list-view").hidden = view !== "list";
      });
    });

    document.getElementById("planner-add-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("task-title").value.trim();
      if (!title) return;
      tasks.unshift({
        id: Date.now(),
        title,
        subject: document.getElementById("task-subject").value,
        date: document.getElementById("task-date").value || "Mon",
        priority: document.getElementById("task-priority").value,
        duration: Number(document.getElementById("task-duration").value) || 30,
        done: false,
      });
      save();
      render();
      e.target.reset();
      if (dateInput) dateInput.value = window.D2Q.localDateISO();
      window.D2Q.showToast("Task added to local planner preview.", "success");
    });

    render();
  });
})();
