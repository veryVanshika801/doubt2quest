/* DOUBT2QUEST — PDF Learning Studio (js/pdf-learning.js) */
(function () {
  "use strict";

  const MAX_BYTES = 10 * 1024 * 1024;
  const DOCS = [
    { name: "Thermodynamics_Lecture_04.pdf", size: "1.8 MB", pages: "14 pages", summary: "Covers the First Law of Thermodynamics, internal energy changes across isothermal, adiabatic, and isobaric processes, and worked PV-diagram examples." },
    { name: "Data_Structures_Notes_Week3.pdf", size: "1.1 MB", pages: "9 pages", summary: "Explains stacks, queues, recursive call frames, postfix expression evaluation, and common boundary conditions." },
  ];

  function renderDocs() {
    document.getElementById("pdf-list-count").textContent = `${DOCS.length} files`;
    const list = document.getElementById("pdf-doc-list");
    list.innerHTML = DOCS.map(
      (d, idx) => `<button type="button" class="list-item" style="width:100%;text-align:left;" data-doc="${idx}"><div class="list-item__main"><div class="list-item__title">${window.D2Q.escapeHtml(d.name)}</div><div class="list-item__meta">${d.size} · ${d.pages}</div></div></button>`
    ).join("");
    list.querySelectorAll("[data-doc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = DOCS[Number(btn.getAttribute("data-doc"))];
        document.getElementById("pdf-doc-title").textContent = d.name;
        document.getElementById("pdf-summary-text").textContent = d.summary;
      });
    });
  }

  function handleFile(file) {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      window.D2Q.showToast("Only PDF files are allowed.", "error");
      return;
    }
    if (file.size > MAX_BYTES) {
      window.D2Q.showToast("File exceeds the 10 MB upload limit.", "error");
      return;
    }
    DOCS.unshift({
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      pages: "Ready for extraction",
      summary: "Validated locally! Server-side text extraction and Gemini summaries connect via /api/pdf/upload in Phase 8.",
    });
    document.getElementById("pdf-doc-title").textContent = file.name;
    document.getElementById("pdf-summary-text").textContent = DOCS[0].summary;
    renderDocs();
    window.D2Q.showToast(`Validated "${file.name}" (${DOCS[0].size}).`, "success");
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderDocs();
    const drop = document.getElementById("pdf-dropzone");
    const input = document.getElementById("pdf-file-input");
    input.addEventListener("change", () => {
      handleFile(input.files[0]);
      input.value = "";
    });
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("is-dragover"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("is-dragover"));
    drop.addEventListener("drop", (e) => {
      e.preventDefault();
      drop.classList.remove("is-dragover");
      handleFile(e.dataTransfer.files[0]);
    });

    document.querySelectorAll("[data-pdf-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.D2Q.showToast(`PDF ${btn.getAttribute("data-pdf-action")} endpoint connects to FastAPI + Gemini in Phase 8.`, "info");
      });
    });

    document.getElementById("pdf-qa-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = document.getElementById("pdf-qa-input").value.trim();
      if (!q) return;
      const box = document.getElementById("pdf-qa-answer");
      box.textContent = `Queued question: "${q}". Grounded PDF answers require the FastAPI backend + Gemini API (Phase 8).`;
      box.hidden = false;
      document.getElementById("pdf-qa-input").value = "";
    });
  });
})();
