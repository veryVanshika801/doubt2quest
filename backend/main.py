"""DOUBT2QUEST FastAPI application entry point."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import Any, Dict

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.config import get_settings

from backend.database.connection import check_db_connection, init_db

logger = logging.getLogger("doubt2quest")
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)

settings = get_settings()

# Planned API router prefixes (mounted automatically as Phases 4–8 implement each module).
PLANNED_ROUTER_SPECS = (
    ("backend.routes.auth", "/api/auth", "Authentication"),
    ("backend.routes.doubts", "/api/doubts", "Doubts"),
    ("backend.routes.quests", "/api/quests", "Quests"),
    ("backend.routes.quizzes", "/api/quizzes", "Quizzes"),
    ("backend.routes.flashcards", "/api/flashcards", "Flashcards"),
    ("backend.routes.pdf", "/api/pdf", "PDF Learning"),
    ("backend.routes.planner", "/api/planner", "Study Planner"),
    ("backend.routes.progress", "/api/progress", "Progress & Analytics"),
    ("backend.routes.syllabus", "/api/syllabus", "Syllabus & Library"),
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite tables and runtime directories on application startup."""
    settings.ensure_runtime_dirs()
    init_db()
    logger.info("DOUBT2QUEST API started in %s mode.", settings.app_env)
    yield


app = FastAPI(
    title=settings.app_name,
    description=(
        "Backend API for DOUBT2QUEST — an AI-powered personalised learning platform "
        "built with FastAPI, SQLAlchemy, SQLite, Pydantic, and Google Gemini API."
    ),
    version=settings.app_version,
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

@app.middleware("http")
async def safe_exception_middleware(request: Request, call_next):
    """Return safe JSON for unhandled errors. Registered BEFORE CORS so CORS stays outermost
    and the browser can still read the 500 response instead of showing a CORS error."""
    try:
        return await call_next(request)
    except Exception as exc:  # noqa: BLE001
        logger.exception("Unhandled error: %s", type(exc).__name__)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An unexpected server error occurred. Please try again."},
        )


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


def register_available_routers(target_app: FastAPI) -> None:
    """Register route modules that expose a FastAPI APIRouter named `router`."""
    import importlib

    for module_path, prefix, tag in PLANNED_ROUTER_SPECS:
        try:
            module = importlib.import_module(module_path)
        except ModuleNotFoundError as exc:
            if exc.name != module_path:
                raise
            continue
        router = getattr(module, "router", None)
        if router is not None:
            target_app.include_router(router, prefix=prefix, tags=[tag])
            logger.info("Registered router %s at %s", module_path, prefix)


register_available_routers(app)


@app.get("/", tags=["System"])
def root() -> Dict[str, Any]:
    """Basic API entry metadata."""
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health", tags=["System"])
def health_check() -> JSONResponse:
    """Return application status and SQLite database connectivity status."""
    db_ok = check_db_connection()
    payload = {
        "status": "ok" if db_ok else "degraded",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
        "database": "connected" if db_ok else "unreachable",
    }
    code = status.HTTP_200_OK if db_ok else status.HTTP_503_SERVICE_UNAVAILABLE
    return JSONResponse(status_code=code, content=payload)
