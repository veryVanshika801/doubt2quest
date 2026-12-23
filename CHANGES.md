# DOUBT2QUEST — Fixes Applied

## Removed unused AI Studio React scaffold

- Removed `package.json`, `vite.config.ts`, `tsconfig.json`, `src/`, `public/`, `.aistudio/`, root `.env.example`, `metadata.json`, and duplicate images.

## Backend and Tests

- Added `pytest.ini` and `backend/__init__.py` so bare `pytest` works.
- Updated tests so they no longer touch the real database.
- Scoped the SQLite foreign-key pragma to the correct database engine.
- Rejected weak JWT secrets in production.
- Moved the 500 error handler into middleware so CORS headers survive.
- Improved login timing so it does not reveal whether an email exists.

## Frontend

- Added a local-date helper to fix IST/UTC planner and daily-quest bugs.
- Added planner week view and corrupt-storage safety.
- Made daily quest steps persistent.
- Fixed the confidence slider.
- Preserved collapsed syllabus chapters.
- Fixed flashcard Save so the card stays flipped.
- Matched quiz difficulty values with the API and added an unanswered-question warning.
- Fixed the revision "Low" colour.
- Prevented duplicate XP notifications for repeated quests.
- Added doubt-form loading state and a 45-second timeout.
- Saved notification toggles through `/api/auth/me`.
- Fixed shell refresh without stacking event listeners.
- Expanded `escapeHtml` to cover semicolons.
- Fixed login and signup validation.
- Removed pre-selected signup subjects.
- Labelled demo XP as "(demo)".

## Project Configuration

- Updated `.gitignore` to exclude the database, uploads, virtual environments, and Python cache files.
- Rewrote the README with accurate setup and run instructions.

## Authentication Follow-up

- Added a backend-issued one-click demo session through `/api/auth/demo-login`.
- Added a demo button to the login page.
- Added development-only demo account creation and reuse.
- Added a regression test for demo login.

## Phase 5 Review Fixes

- **Project hygiene:** Removed `node_modules`, `.venv`, `__MACOSX`, regenerated AI Studio React scaffold, `backend/.env`, and local SQLite database from the shipped ZIP (275 MB → approximately 2.7 MB). Keep your own `.env` and database locally.
- **Gemini timeouts:** Disabled retries for Gemini timeouts to prevent requests from exceeding the browser's 45-second limit and creating duplicate doubts or XP.
- **Prompt hardening:** Strip delimiter tags from student input and delimit follow-up context.
- **Placeholder API keys:** Detect placeholder values such as `your_...`, `paste...`, and `replace...` as unconfigured. Production JWT validation also rejects placeholder secrets.
- **Demo account security:** Generate a random, unknown demo password instead of using a public hard-coded password. Seed the demo level using the shared XP rule.
- **Level calculation:** Unified the level formula in `services/progress_service.py` at 375 XP per level, matching the dashboard (1,240 XP = Level 4, 260 XP remaining).
- **Doubt search:** Escape `%` and `_` in search queries.
- **Doubt interface:** Prevent the badge from saying "Saved" for unsaved doubts, change the history label to "N doubts", and clear expired sessions with a clear message.
- **Tests:** Updated `test_doubts.py` so it does not touch the real database. Added tests for retry rules, tag stripping, level calculation, demo login in production, and demo password security.
- **Login styling:** Added `.auth-demo-divider` CSS for the login page's "OR" divider.