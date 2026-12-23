"""SQLAlchemy ORM models for all 22 DOUBT2QUEST database tables."""

from __future__ import annotations

from datetime import date, datetime, timezone
from typing import List, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.database.connection import Base


def utcnow() -> datetime:
    """Timezone-aware UTC timestamp helper."""
    return datetime.now(timezone.utc)


# 1. User
class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    learning_level: Mapped[str] = mapped_column(String(40), default="undergraduate", nullable=False)
    preferred_subjects: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    token_version: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    notify_daily_quest: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    notify_weak_topics: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    notify_weekly_digest: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    doubts: Mapped[List["Doubt"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    saved_explanations: Mapped[List["SavedExplanation"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    quizzes: Mapped[List["Quiz"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    quiz_attempts: Mapped[List["QuizAttempt"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    flashcards: Mapped[List["Flashcard"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    quests: Mapped[List["Quest"]] = relationship(back_populates="owner", cascade="all, delete-orphan")
    quest_progress: Mapped[List["QuestProgress"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    progress: Mapped[Optional["UserProgress"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    confidence_ratings: Mapped[List["ConfidenceRating"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    revision_plans: Mapped[List["RevisionPlan"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    study_tasks: Mapped[List["StudyTask"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    user_achievements: Mapped[List["UserAchievement"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    daily_quest_completions: Mapped[List["DailyQuestCompletion"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    syllabus_progress: Mapped[List["SyllabusProgress"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    library_items: Mapped[List["LibraryItem"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    uploaded_documents: Mapped[List["UploadedDocument"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


# 2. Doubt
class Doubt(Base):
    __tablename__ = "doubts"
    __table_args__ = (Index("ix_doubts_user_subject", "user_id", "subject"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    parent_doubt_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("doubts.id", ondelete="SET NULL"), nullable=True
    )
    subject: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    topic: Mapped[Optional[str]] = mapped_column(String(120), nullable=True, index=True)
    difficulty: Mapped[str] = mapped_column(String(30), default="intermediate", nullable=False)
    question: Mapped[str] = mapped_column(Text, nullable=False)
    explanation_json: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="doubts")
    followups: Mapped[List["Doubt"]] = relationship(back_populates="parent_doubt")
    parent_doubt: Mapped[Optional["Doubt"]] = relationship(
        back_populates="followups", remote_side=[id]
    )
    saved_entries: Mapped[List["SavedExplanation"]] = relationship(
        back_populates="doubt", cascade="all, delete-orphan"
    )


# 3. SavedExplanation
class SavedExplanation(Base):
    __tablename__ = "saved_explanations"
    __table_args__ = (
        UniqueConstraint("user_id", "doubt_id", name="uq_saved_explanation_user_doubt"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    doubt_id: Mapped[int] = mapped_column(ForeignKey("doubts.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    subject: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    summary_text: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="saved_explanations")
    doubt: Mapped["Doubt"] = relationship(back_populates="saved_entries")


# 4. Quiz
class Quiz(Base):
    __tablename__ = "quizzes"
    __table_args__ = (Index("ix_quizzes_user_subject", "user_id", "subject"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    source_doubt_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("doubts.id", ondelete="SET NULL"), nullable=True
    )
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    subject: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    topic: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    difficulty: Mapped[str] = mapped_column(String(30), default="intermediate", nullable=False)
    time_limit_seconds: Mapped[int] = mapped_column(Integer, default=300, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="quizzes")
    questions: Mapped[List["QuizQuestion"]] = relationship(
        back_populates="quiz", cascade="all, delete-orphan"
    )
    attempts: Mapped[List["QuizAttempt"]] = relationship(
        back_populates="quiz", cascade="all, delete-orphan"
    )


# 5. QuizQuestion
class QuizQuestion(Base):
    __tablename__ = "quiz_questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    quiz_id: Mapped[int] = mapped_column(ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True)
    question_type: Mapped[str] = mapped_column(String(20), nullable=False)  # mcq | tf | short
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    options_json: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    correct_answer: Mapped[str] = mapped_column(String(255), nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    quiz: Mapped["Quiz"] = relationship(back_populates="questions")


# 6. QuizAttempt
class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"
    __table_args__ = (Index("ix_quiz_attempts_user_created", "user_id", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    quiz_id: Mapped[int] = mapped_column(ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True)
    answers_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    total_questions: Mapped[int] = mapped_column(Integer, nullable=False)
    percentage: Mapped[float] = mapped_column(Float, nullable=False)
    duration_seconds: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    xp_awarded: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="quiz_attempts")
    quiz: Mapped["Quiz"] = relationship(back_populates="attempts")


# 7. Flashcard
class Flashcard(Base):
    __tablename__ = "flashcards"
    __table_args__ = (Index("ix_flashcards_user_subject", "user_id", "subject"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    source_doubt_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("doubts.id", ondelete="SET NULL"), nullable=True
    )
    subject: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    topic: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    front_text: Mapped[str] = mapped_column(Text, nullable=False)
    back_text: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="new", nullable=False)  # new | known | review
    is_saved: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="flashcards")


# 8. Quest
class Quest(Base):
    __tablename__ = "quests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    owner_user_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    subject: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    topic: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    difficulty: Mapped[str] = mapped_column(String(30), default="intermediate", nullable=False)
    objective: Mapped[str] = mapped_column(Text, nullable=False)
    steps_json: Mapped[List[dict]] = mapped_column(JSON, default=list, nullable=False)
    xp_reward: Mapped[int] = mapped_column(Integer, default=120, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    owner: Mapped[Optional["User"]] = relationship(back_populates="quests")
    progress_records: Mapped[List["QuestProgress"]] = relationship(
        back_populates="quest", cascade="all, delete-orphan"
    )


# 9. QuestProgress
class QuestProgress(Base):
    __tablename__ = "quest_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "quest_id", name="uq_quest_progress_user_quest"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    quest_id: Mapped[int] = mapped_column(ForeignKey("quests.id", ondelete="CASCADE"), nullable=False, index=True)
    completed_steps: Mapped[List[int]] = mapped_column(JSON, default=list, nullable=False)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    xp_awarded: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="quest_progress")
    quest: Mapped["Quest"] = relationship(back_populates="progress_records")


# 10. UserProgress
class UserProgress(Base):
    __tablename__ = "user_progress"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True
    )
    total_xp: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    level: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    current_streak: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    best_streak: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_activity_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    doubts_solved: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    quizzes_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    quests_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    flashcards_mastered: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="progress")


# 11. ConfidenceRating
class ConfidenceRating(Base):
    __tablename__ = "confidence_ratings"
    __table_args__ = (
        UniqueConstraint("user_id", "subject", "topic", name="uq_confidence_user_topic"),
        CheckConstraint("rating >= 1 AND rating <= 5", name="ck_confidence_range"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subject: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    topic: Mapped[str] = mapped_column(String(120), nullable=False)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="confidence_ratings")


# 12. RevisionPlan
class RevisionPlan(Base):
    __tablename__ = "revision_plans"
    __table_args__ = (Index("ix_revision_user_priority", "user_id", "priority", "is_completed"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subject: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    topic: Mapped[str] = mapped_column(String(120), nullable=False)
    priority: Mapped[str] = mapped_column(String(20), default="medium", nullable=False)
    priority_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    scheduled_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="revision_plans")


# 13. StudyTask
class StudyTask(Base):
    __tablename__ = "study_tasks"
    __table_args__ = (Index("ix_study_tasks_user_date", "user_id", "scheduled_date"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subject: Mapped[str] = mapped_column(String(80), nullable=False)
    topic: Mapped[str] = mapped_column(String(160), nullable=False)
    priority: Mapped[str] = mapped_column(String(20), default="Medium", nullable=False)
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    scheduled_date: Mapped[date] = mapped_column(Date, nullable=False)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="study_tasks")


# 14. Achievement
class Achievement(Base):
    __tablename__ = "achievements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(60), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    xp_reward: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    criterion_type: Mapped[str] = mapped_column(String(50), nullable=False)
    criterion_target: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    awards: Mapped[List["UserAchievement"]] = relationship(
        back_populates="achievement", cascade="all, delete-orphan"
    )


# 15. UserAchievement (Unique constraint prevents duplicate badge awards)
class UserAchievement(Base):
    __tablename__ = "user_achievements"
    __table_args__ = (
        UniqueConstraint("user_id", "achievement_id", name="uq_user_achievement_once"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    achievement_id: Mapped[int] = mapped_column(
        ForeignKey("achievements.id", ondelete="CASCADE"), nullable=False, index=True
    )
    earned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="user_achievements")
    achievement: Mapped["Achievement"] = relationship(back_populates="awards")


# 16. DailyQuest
class DailyQuest(Base):
    __tablename__ = "daily_quests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    quest_date: Mapped[date] = mapped_column(Date, unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    subject: Mapped[str] = mapped_column(String(80), nullable=False)
    topic: Mapped[str] = mapped_column(String(120), nullable=False)
    instructions: Mapped[str] = mapped_column(Text, nullable=False)
    steps_json: Mapped[List[dict]] = mapped_column(JSON, default=list, nullable=False)
    xp_reward: Mapped[int] = mapped_column(Integer, default=60, nullable=False)

    completions: Mapped[List["DailyQuestCompletion"]] = relationship(
        back_populates="daily_quest", cascade="all, delete-orphan"
    )


# 17. DailyQuestCompletion (Unique constraint prevents duplicate XP reward claims)
class DailyQuestCompletion(Base):
    __tablename__ = "daily_quest_completions"
    __table_args__ = (
        UniqueConstraint("user_id", "daily_quest_id", name="uq_daily_quest_claim_once"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    daily_quest_id: Mapped[int] = mapped_column(
        ForeignKey("daily_quests.id", ondelete="CASCADE"), nullable=False, index=True
    )
    xp_awarded: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="daily_quest_completions")
    daily_quest: Mapped["DailyQuest"] = relationship(back_populates="completions")


# 18. Subject
class Subject(Base):
    __tablename__ = "subjects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    topics: Mapped[List["SyllabusTopic"]] = relationship(
        back_populates="subject", cascade="all, delete-orphan"
    )


# 19. SyllabusTopic
class SyllabusTopic(Base):
    __tablename__ = "syllabus_topics"
    __table_args__ = (Index("ix_syllabus_subject_chapter", "subject_id", "chapter"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    subject_id: Mapped[int] = mapped_column(
        ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    chapter: Mapped[str] = mapped_column(String(140), nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    prerequisite_topic_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("syllabus_topics.id", ondelete="SET NULL"), nullable=True
    )

    subject: Mapped["Subject"] = relationship(back_populates="topics")
    user_progress: Mapped[List["SyllabusProgress"]] = relationship(
        back_populates="topic", cascade="all, delete-orphan"
    )


# 20. SyllabusProgress
class SyllabusProgress(Base):
    __tablename__ = "syllabus_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "topic_id", name="uq_syllabus_progress_user_topic"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    topic_id: Mapped[int] = mapped_column(
        ForeignKey("syllabus_topics.id", ondelete="CASCADE"), nullable=False, index=True
    )
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped["User"] = relationship(back_populates="syllabus_progress")
    topic: Mapped["SyllabusTopic"] = relationship(back_populates="user_progress")


# 21. LibraryItem
class LibraryItem(Base):
    __tablename__ = "library_items"
    __table_args__ = (Index("ix_library_user_type", "user_id", "item_type"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    item_type: Mapped[str] = mapped_column(String(32), nullable=False)  # doubt|explanation|flashcard|pdf|bookmark
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    subject: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    reference_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="library_items")


# 22. UploadedDocument
class UploadedDocument(Base):
    __tablename__ = "uploaded_documents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    page_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    extracted_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    summary_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="uploaded_documents")
