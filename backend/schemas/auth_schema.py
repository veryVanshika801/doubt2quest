"""Pydantic schemas for authentication and user profile operations."""

from __future__ import annotations

import re
from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

LearningLevel = Literal["high_school", "undergraduate", "postgraduate", "self_paced"]

PASSWORD_MAX_LEN = 72  # bcrypt hard input limit


def _validate_strong_password(value: str) -> str:
    """Enforce baseline password complexity for student accounts."""
    if len(value) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if len(value.encode("utf-8")) > PASSWORD_MAX_LEN:
        raise ValueError("Password must be 72 bytes or fewer.")
    if not re.search(r"[A-Z]", value):
        raise ValueError("Password must contain at least one uppercase letter.")
    if not re.search(r"[a-z]", value):
        raise ValueError("Password must contain at least one lowercase letter.")
    if not re.search(r"\d", value):
        raise ValueError("Password must contain at least one digit.")
    return value


class SignupRequest(BaseModel):
    """Payload for registering a new student account."""

    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=PASSWORD_MAX_LEN)
    confirm_password: str = Field(..., min_length=8, max_length=PASSWORD_MAX_LEN)
    learning_level: LearningLevel = "undergraduate"
    preferred_subjects: List[str] = Field(default_factory=list, min_length=1, max_length=10)

    @field_validator("email")
    @classmethod
    def _normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("full_name")
    @classmethod
    def _clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must contain at least 2 characters.")
        return cleaned

    @field_validator("password")
    @classmethod
    def _check_strength(cls, value: str) -> str:
        return _validate_strong_password(value)

    @field_validator("preferred_subjects")
    @classmethod
    def _clean_subjects(cls, value: List[str]) -> List[str]:
        cleaned = [s.strip() for s in value if s and s.strip()]
        if not cleaned:
            raise ValueError("Select at least one preferred subject.")
        return list(dict.fromkeys(cleaned))

    @model_validator(mode="after")
    def _passwords_match(self) -> "SignupRequest":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


class LoginRequest(BaseModel):
    """Payload for student login."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=PASSWORD_MAX_LEN)
    remember_me: bool = False

    @field_validator("email")
    @classmethod
    def _normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class ForgotPasswordRequest(BaseModel):
    """Payload for requesting password reset instructions."""

    email: EmailStr

    @field_validator("email")
    @classmethod
    def _normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class ChangePasswordRequest(BaseModel):
    """Payload for changing password while authenticated."""

    current_password: str = Field(..., min_length=1, max_length=PASSWORD_MAX_LEN)
    new_password: str = Field(..., min_length=8, max_length=PASSWORD_MAX_LEN)
    confirm_new_password: str = Field(..., min_length=8, max_length=PASSWORD_MAX_LEN)

    @field_validator("new_password")
    @classmethod
    def _check_new_strength(cls, value: str) -> str:
        return _validate_strong_password(value)

    @model_validator(mode="after")
    def _confirm_matches(self) -> "ChangePasswordRequest":
        if self.new_password != self.confirm_new_password:
            raise ValueError("New passwords do not match.")
        if self.new_password == self.current_password:
            raise ValueError("New password must differ from the current password.")
        return self


class ProfileUpdateRequest(BaseModel):
    """Payload for updating student profile and notification preferences."""

    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    learning_level: Optional[LearningLevel] = None
    preferred_subjects: Optional[List[str]] = Field(default=None, max_length=10)
    notify_daily_quest: Optional[bool] = None
    notify_weak_topics: Optional[bool] = None
    notify_weekly_digest: Optional[bool] = None

    @field_validator("full_name")
    @classmethod
    def _clean_optional_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must contain at least 2 characters.")
        return cleaned

    @field_validator("preferred_subjects")
    @classmethod
    def _clean_optional_subjects(cls, value: Optional[List[str]]) -> Optional[List[str]]:
        if value is None:
            return None
        cleaned = [s.strip() for s in value if s and s.strip()]
        if not cleaned:
            raise ValueError("Provide at least one preferred subject.")
        return list(dict.fromkeys(cleaned))


class UserResponse(BaseModel):
    """Public user profile response (never exposes password_hash or token_version)."""

    id: int
    full_name: str
    email: EmailStr
    learning_level: str
    preferred_subjects: List[str] = Field(default_factory=list)
    notify_daily_quest: bool = True
    notify_weak_topics: bool = True
    notify_weekly_digest: bool = False
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    """Authentication token response returned on login, signup, and password rotation."""

    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    user: UserResponse


class MessageResponse(BaseModel):
    """Simple structured message response."""

    message: str
    detail_note: Optional[str] = None
