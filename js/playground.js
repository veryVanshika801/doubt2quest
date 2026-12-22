/* DOUBT2QUEST — Safe Non-Executing Coding Playground (js/playground.js) */
(function () {
  "use strict";

  const PROBLEMS = [
    {
      id: 1,
      title: "Sum of Natural Numbers (Recursion)",
      desc: "Write a recursive function that returns 1 + 2 + ... + n for a positive integer n.",
      io: "Input: n = 5  |  Expected Output: 15",
      hint: "Base case: when n <= 1 return n. Recursive case: return n + sum_n(n - 1).",
      templates: {
        python: "def sum_n(n):\n    if n <= 1:\n        return n\n    return n + sum_n(n - 1)\n\nprint(sum_n(5))",
        javascript: "function sumN(n) {\n  if (n <= 1) return n;\n  return n + sumN(n - 1);\n}\nconsole.log(sumN(5));",
        cpp: "int sumN(int n) {\n  if (n <= 1) return n;\n  return n + sumN(n - 1);\n}",
      },
    },
    {
      id: 2,
      title: "Reverse a String",
      desc: "Given a string s, return a new string with its characters in reverse order.",
      io: "Input: 'quest'  |  Expected Output: 'tseuq'",
      hint: "In Python use slicing s[::-1], or build the string backwards with a loop.",
      templates: {
        python: "def reverse_text(s):\n    return s[::-1]\n\nprint(reverse_text('quest'))",
        javascript: "function reverseText(s) {\n  return s.split('').reverse().join('');\n}",
        cpp: "std::string reverseText(std::string s) {\n  std::reverse(s.begin(), s.end());\n  return s;\n}",
      },
    },
    {
      id: 3,
      title: "Check Balanced Parentheses",
      desc: "Return True if every opening bracket '(' is properly closed by ')'.",
      io: "Input: '(())()'  |  Expected Output: True",
      hint: "Track a counter (or stack). Never let the counter drop below zero, and check it equals 0 at the end.",
      templates: {
        python: "def is_balanced(text):\n    balance = 0\n    for ch in text:\n        if ch == '(': balance += 1\n        elif ch == ')': balance -= 1\n        if balance < 0: return False\n    return balance == 0",
        javascript: "function isBalanced(text) {\n  let bal = 0;\n  for (const ch of text) {\n    if (ch === '(') bal++;\n    else if (ch === ')') bal--;\n    if (bal < 0) return false;\n  }\n  return bal === 0;\n}",
        cpp: "bool isBalanced(const std::string& text) {\n  int bal = 0;\n  for (char ch : text) {\n    if (ch == '(') bal++;\n    else if (ch == ')') bal--;\n    if (bal < 0) return false;\n  }\n  return bal == 0;\n}",
      },
    },
  ];

  let active = PROBLEMS[0];
  let lang = "python";

  function loadProblem(p) {
    active = p;
    document.getElementById("pg-problem-title").textContent = p.title;
    document.getElementById("pg-problem-desc").textContent = p.desc;
    document.getElementById("pg-sample-io").textContent = p.io;
    document.getElementById("pg-editor").value = p.templates[lang];
    document.getElementById("pg-hint-box").hidden = true;
    document.getElementById("pg-hint-box").textContent = p.hint;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const list = document.getElementById("pg-problems-list");
    list.innerHTML = PROBLEMS.map(
      (p, i) => `<button type="button" class="list-item" style="width:100%;text-align:left;" data-prob="${i}"><div class="list-item__main"><div class="list-item__title">${p.title}</div></div></button>`
    ).join("");
    list.querySelectorAll("[data-prob]").forEach((btn) => {
      btn.addEventListener("click", () => loadProblem(PROBLEMS[Number(btn.getAttribute("data-prob"))]));
    });

    document.getElementById("pg-language").addEventListener("change", (e) => {
      lang = e.target.value;
      document.getElementById("pg-editor").value = active.templates[lang];
    });
    document.getElementById("pg-hint-btn").addEventListener("click", () => {
      document.getElementById("pg-hint-box").hidden = false;
    });
    document.getElementById("pg-reset-btn").addEventListener("click", () => {
      document.getElementById("pg-editor").value = active.templates[lang];
      window.D2Q.showToast("Editor reset to starter code.", "info");
    });
    document.getElementById("pg-check-btn").addEventListener("click", () => {
      const code = document.getElementById("pg-editor").value.trim();
      const out = document.getElementById("pg-output");
      if (!code) {
        out.textContent = "Please write a solution before reviewing.";
        return;
      }
      out.textContent = `[Safe Practice Mode — No server execution]\nProblem: ${active.title}\nLanguage: ${lang}\nLines drafted: ${code.split("\n").length}\n\nSample check:\n${active.io}\n\nChecklist:\n- Does your code handle the base/empty case?\n- Walk through the loop or recursive call step by step.\n- Hint: ${active.hint}`;
    });

    loadProblem(PROBLEMS[0]);
  });
})();
