"""Pydantic schemas for AI doubt submission, structured explanations, and follow-ups."""

from __future__ import annotations

from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

DifficultyLevel = Literal["beginner", "intermediate", "advanced"]


class DoubtCreateRequest(BaseModel):
    """Payload for submitting a new student doubt."""

    question: str = Field(..., min_length=5, max_length=2000)
    subject: str = Field(..., min_length=2, max_length=80)
    topic: Optional[str] = Field(default=None, max_length=120)
    difficulty: DifficultyLevel = "intermediate"

    @field_validator("question", "subject")
    @classmethod
    def _strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("topic")
    @classmethod
    def _clean_topic(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class ExplanationResponse(BaseModel):
    """Structured 7-part explanation returned by the AI Doubt Solver."""

    simple: str
    breakdown: str
    steps: str
    example: str
    points: str
    summary: str
    practice: str


class FollowUpRequest(BaseModel):
    """Payload for asking a follow-up question on an existing doubt."""

    question: str = Field(..., min_length=3, max_length=1500)

    @field_validator("question")
    @classmethod
    def _strip_question(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Follow-up question must be at least 3 characters.")
        return cleaned


class DoubtResponse(BaseModel):
    """Response representation of a stored doubt and its structured explanation."""

    id: int
    subject: str
    topic: Optional[str] = None
    difficulty: str
    question: str
    parent_doubt_id: Optional[int] = None
    explanation: Optional[ExplanationResponse] = None
    xp_awarded: int = 0
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DoubtDetailResponse(DoubtResponse):
    """Single doubt response including chronological follow-ups and bookmark state."""

    is_saved: bool = False
    followups: List[DoubtResponse] = Field(default_factory=list)


class DoubtListResponse(BaseModel):
    """Paginated list of a student's doubts."""

    items: List[DoubtResponse] = Field(default_factory=list)
    total: int = 0


class SaveExplanationRequest(BaseModel):
    """Optional custom title when saving a doubt explanation."""

    title: Optional[str] = Field(default=None, max_length=180)

    @field_validator("title")
    @classmethod
    def _clean_title(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class SavedExplanationResponse(BaseModel):
    """Saved explanation bookmark returned from /api/doubts/saved and /save."""

    id: int
    doubt_id: int
    title: str
    subject: str
    summary_text: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
