"""Application configuration loaded from environment variables."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Absolute directories derived from backend/config.py so paths work from any CWD.
BACKEND_DIR: Path = Path(__file__).resolve().parent
PROJECT_ROOT: Path = BACKEND_DIR.parent
DATA_DIR: Path = BACKEND_DIR / "data"
UPLOADS_DIR: Path = PROJECT_ROOT / "uploads"
DEFAULT_DB_PATH: Path = DATA_DIR / "doubt2quest.db"


class Settings(BaseSettings):
    """Typed environment settings for DOUBT2QUEST API."""

    app_name: str = "DOUBT2QUEST API"
    app_version: str = "0.3.0"
    app_env: str = "development"
    debug: bool = False

    # Google Gemini AI (server-side only; never exposed to frontend)
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    ai_request_timeout_seconds: int = 30

    # SQLite Database inside backend/data/
    database_url: str = f"sqlite:///{DEFAULT_DB_PATH.as_posix()}"

    # JWT Authentication
    jwt_secret_key: str = "dev-only-change-this-secret-before-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # CORS (comma-separated origins for local VS Code Live Server / browser testing)
    cors_origins: str = "http://127.0.0.1:5500,http://localhost:5500"

    # Safe Upload Limits
    max_upload_mb: int = 10

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @model_validator(mode="after")
    def _reject_weak_secret_in_production(self) -> "Settings":
        if self.app_env.lower() == "production":
            secret = self.jwt_secret_key.strip().lower()
            placeholder = secret.startswith(("replace", "dev-only", "change", "your", "secret"))
            if len(secret) < 32 or placeholder:
                raise ValueError(
                    "Set a strong, unique JWT_SECRET_KEY (32+ chars, not a placeholder) when APP_ENV=production."
                )
        return self

    @property
    def cors_origin_list(self) -> List[str]:
        """Return cleaned list of allowed CORS origins."""
        return [
            origin.strip().rstrip("/")
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    @property
    def resolved_database_url(self) -> str:
        """
        Normalize SQLite URLs so relative paths resolve safely against PROJECT_ROOT
        and never create stray DB files outside backend/data/.
        """
        raw = self.database_url.strip()
        if raw.startswith("sqlite:///"):
            path_part = raw[len("sqlite:///"):]
            if path_part == ":memory:":
                return raw
            db_path = Path(path_part)
            if not db_path.is_absolute():
                db_path = (PROJECT_ROOT / db_path).resolve()
            db_path.parent.mkdir(parents=True, exist_ok=True)
            return f"sqlite:///{db_path.as_posix()}"
        return raw

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    def ensure_runtime_dirs(self) -> None:
        """Ensure approved runtime data and upload directories exist."""
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    settings = Settings()
    settings.ensure_runtime_dirs()
    return settings
