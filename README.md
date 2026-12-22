# DOUBT2QUEST — AI-Powered Personalised Learning Platform

DOUBT2QUEST transforms students' doubts into personalised learning journeys:

**Ask a Doubt → Understand → Practise → Complete Quest → Revise → Track Progress**

## Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (Fetch API, Responsive CSS)
- **Backend**: Python, FastAPI, Uvicorn *(planned in Phases 3–8)*
- **Database**: SQLite with SQLAlchemy *(planned in Phase 3)*
- **Validation**: Pydantic *(planned in Phase 3)*
- **AI**: Google Gemini API via server-side Python backend *(planned in Phase 5)*
- **Testing**: Pytest + FastAPI Swagger Docs *(planned in Phase 9)*

## Phase Status

- **Phase 1 (Complete)**: Design system, landing page, login/signup, shared JS helpers, illustrations.
- **Phase 2 (Complete)**: Student dashboard and all 18 `pages/*.html` views, running on clearly labelled demo data.
- **Phases 3–4 (Complete)**: FastAPI app, SQLite models (22 tables), JWT auth routes (`/api/auth/*`), auth tests.
- **Phases 5–10 (Planned)**: Gemini doubt solver, quests, quizzes, flashcards, revision, PDF learning, planner, syllabus, library.

## Run the Prototype (frontend only — no install needed)

1. Open the project folder in **VS Code** and install the **Live Server** extension.
2. Right-click `index.html` -> **Open with Live Server** (serves on port 5500).
3. Explore the landing page, then open `pages/dashboard.html` for the 18-page student app (demo data).
4. Open from Live Server, not by double-clicking: browsers send `Origin: null` for `file://` pages, which CORS blocks.

## Run Frontend + Backend (real login / signup / profile)

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate     macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
cp backend/.env.example backend/.env      # set JWT_SECRET_KEY (and GEMINI_API_KEY later)
uvicorn backend.main:app --reload --port 8000
```

Then use `login.html` / `signup.html` from Live Server. API docs: http://127.0.0.1:8000/docs.
If you serve the frontend on a port other than 5500, add it to `CORS_ORIGINS` in `backend/.env`.

Run tests from the project root with `pytest` (config in `pytest.ini`).



## Demo Login

On `login.html`, choose **Explore with Demo Account**. The backend creates or reuses
`demo@doubt2quest.com` and returns a normal JWT session. This shared demo endpoint is
available only when `APP_ENV` is not `production`; it is intentionally disabled in production.
