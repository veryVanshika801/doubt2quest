# DOUBT2QUEST — AI-Powered Personalised Learning Platform

DOUBT2QUEST transforms students' doubts into personalised learning journeys:

**Ask a Doubt → Understand → Practise → Complete Quest → Revise → Track Progress**

## Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (Fetch API, Responsive CSS)
- **Backend**: Python 3.11+, FastAPI, Uvicorn
- **Database**: SQLite with SQLAlchemy
- **Validation**: Pydantic
- **AI**: Google Gemini API via the server-side Python backend (key never reaches the browser)
- **Testing**: Pytest + FastAPI Swagger Docs (`/docs`)

## Phase Status

- **Phase 1 (Complete)**: Design system, landing page, login/signup, shared JS helpers, illustrations.
- **Phase 2 (Complete)**: Student dashboard and all 18 `pages/*.html` views, running on clearly labelled demo data.
- **Phases 3–4 (Complete)**: FastAPI app, SQLite models (22 tables), JWT auth routes (`/api/auth/*`), auth tests.
- **Phase 5 (Complete)**: Gemini 7-part doubt solver (`/api/doubts/*`): submit, history, follow-ups, save/bookmark, delete, XP + streak, demo login.
- **Phases 6–10 (Planned)**: progress API, quizzes, flashcards, quests, revision, analytics, PDF learning, planner, syllabus, library.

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
cp backend/.env.example backend/.env      # set JWT_SECRET_KEY and GEMINI_API_KEY (key from Google AI Studio)
uvicorn backend.main:app --reload --port 8000
```

Then use `login.html` / `signup.html` from Live Server. API docs: http://127.0.0.1:8000/docs.
If you serve the frontend on a port other than 5500, add it to `CORS_ORIGINS` in `backend/.env`.

Always start `uvicorn` and `pytest` from the **project root** (not from inside `backend/`).
Use **Python 3.11 or newer** (3.9 is end-of-life). Never commit `backend/.env` or share your Gemini key.

<<<<<<< HEAD
=======
Run tests with `pytest` (config in `pytest.ini`). Tests stub Gemini, so no key or network is needed.

>>>>>>> e8f20d5 (Fix authentication and integrate AI doubt solver)


## Demo Login

On `login.html`, choose **Explore with Demo Account**. The backend creates or reuses
`demo@doubt2quest.com` and returns a normal JWT session. This shared demo endpoint is
available only when `APP_ENV` is not `production`; it is intentionally disabled in production.
