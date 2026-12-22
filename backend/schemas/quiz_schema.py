"""Pydantic schemas for quiz generation, submission, and scored results."""

from __future__ import annotations

from datetime import datetime
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

DifficultyLevel = Literal["beginner", "intermediate", "advanced"]
QuestionType = Literal["mcq", "tf", "short"]


class QuizGenerateRequest(BaseModel):
    """Payload for generating a new structured quiz."""

    subject: str = Field(..., min_length=2, max_length=80)
    topic: str = Field(..., min_length=2, max_length=120)
    difficulty: DifficultyLevel = "intermediate"
    num_questions: int = Field(default=5, ge=1, le=20)
    source_doubt_id: Optional[int] = None


class QuizQuestionSchema(BaseModel):
    """Question schema sent to the student during an active quiz."""

    id: int
    question_type: QuestionType
    prompt: str
    options: Optional[List[str]] = None
    order_index: int = 0

    model_config = ConfigDict(from_attributes=True)


class QuizResponse(BaseModel):
    """Quiz metadata and ordered questions (correct answers withheld until graded)."""

    id: int
    title: str
    subject: str
    topic: str
    difficulty: str
    time_limit_seconds: int
    questions: List[QuizQuestionSchema] = Field(default_factory=list)
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class QuizSubmissionRequest(BaseModel):
    """Student answers submitted for scoring (question_id -> answer string)."""

    answers: Dict[int, str] = Field(default_factory=dict)
    duration_seconds: Optional[int] = Field(default=None, ge=0, le=7200)


class QuizQuestionFeedback(BaseModel):
    """Per-question grading breakdown returned after submission."""

    question_id: int
    prompt: str
    user_answer: str
    correct_answer: str
    is_correct: bool
    explanation: str


class QuizResultResponse(BaseModel):
    """Final scored quiz attempt returned after submission."""

    attempt_id: int
    quiz_id: int
    score: int
    total_questions: int
    percentage: float
    xp_awarded: int
    feedback: List[QuizQuestionFeedback] = Field(default_factory=list)
    created_at: datetime
