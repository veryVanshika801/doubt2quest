# DOUBT2QUEST — fixes applied

**Removed (unused AI Studio React scaffold):** package.json, vite.config.ts, tsconfig.json, src/, public/, .aistudio/, root .env.example, metadata.json, duplicate images.

**Backend/tests:** pytest.ini + backend/__init__.py (bare `pytest` works); tests no longer touch the real DB; FK pragma bound to this engine only; weak JWT secret rejected in production; 500 handler moved into middleware so CORS headers survive; login timing no longer reveals which emails exist.

**Frontend:** local-date helper (fixes IST/UTC planner + daily-quest bug); planner week view + corrupt-storage safety; daily quest steps persist; confidence slider works; syllabus keeps collapsed chapters; flashcard Save keeps flip; quiz difficulty values match API + unanswered warning; revision "Low" colour; quest no repeat XP toast; doubt form loading state + 45 s timeout; notification toggles save to /api/auth/me; shell refresh without stacking listeners; escapeHtml covers '; login/signup validation fixes; signup no pre-selected subjects; fake XP labelled "(demo)".

**Project:** .gitignore now excludes DB, uploads, venv, pycache; README rewritten with accurate run steps.

- **Authentication follow-up:** Added a backend-issued one-click demo session (`/api/auth/demo-login`), login-page demo button, development-only demo account creation/reuse, regression test, and corrected README backend startup instructions to run from `backend/`.
