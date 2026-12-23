"""Business logic for storing, retrieving, saving, and threading student doubts."""

from __future__ import annotations

from datetime import date, timedelta
from typing import List, Optional, Tuple

from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.database.models import Doubt, SavedExplanation, User, UserProgress
from backend.schemas.doubt_schema import (
    DoubtCreateRequest,
    DoubtDetailResponse,
    DoubtResponse,
    ExplanationResponse,
    FollowUpRequest,
)
from backend.services.ai_service import (
    generate_doubt_explanation,
    generate_followup_explanation,
)
from backend.services.progress_service import XP_PER_LEVEL, level_for_xp  # noqa: F401

DOUBT_XP_REWARD = 20
FOLLOWUP_XP_REWARD = 5


def _to_explanation(data: Optional[dict]) -> Optional[ExplanationResponse]:
    if not data or not isinstance(data, dict):
        return None
    try:
        return ExplanationResponse.model_validate(data)
    except Exception:
        return None


def serialize_doubt(doubt: Doubt, xp_awarded: int = 0) -> DoubtResponse:
    """Convert an ORM Doubt row to its safe Pydantic response model."""
    return DoubtResponse(
        id=doubt.id,
        subject=doubt.subject,
        topic=doubt.topic,
        difficulty=doubt.difficulty,
        question=doubt.question,
        parent_doubt_id=doubt.parent_doubt_id,
        explanation=_to_explanation(doubt.explanation_json),
        xp_awarded=xp_awarded,
        created_at=doubt.created_at,
    )


def _award_learning_xp(db: Session, user: User, xp_delta: int, *, increment_doubt: bool) -> None:
    """Update UserProgress XP, level, doubt count, and daily study streak atomically."""
    progress = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
    if progress is None:
        progress = UserProgress(
            user_id=user.id,
            total_xp=0,
            level=1,
            current_streak=0,
            best_streak=0,
            doubts_solved=0,
        )
        db.add(progress)
        db.flush()

    today = date.today()
    if progress.last_activity_date is None:
        progress.current_streak = 1
    elif progress.last_activity_date == today:
        progress.current_streak = max(1, progress.current_streak)
    elif progress.last_activity_date == today - timedelta(days=1):
        progress.current_streak += 1
    else:
        progress.current_streak = 1

    progress.last_activity_date = today
    progress.best_streak = max(progress.best_streak, progress.current_streak)
    progress.total_xp += xp_delta
    progress.level = level_for_xp(progress.total_xp)
    if increment_doubt:
        progress.doubts_solved += 1
    db.add(progress)


def create_doubt(db: Session, user: User, payload: DoubtCreateRequest) -> DoubtResponse:
    """
    Generate a 7-part Gemini explanation first, then persist the doubt and award XP.
    Calling Gemini before db.add ensures failed AI requests never leave partial rows.
    """
    explanation = generate_doubt_explanation(
        question=payload.question,
        subject=payload.subject,
        difficulty=payload.difficulty,
        learning_level=user.learning_level,
        topic=payload.topic,
    )

    doubt = Doubt(
        user_id=user.id,
        subject=payload.subject,
        topic=payload.topic,
        difficulty=payload.difficulty,
        question=payload.question,
        explanation_json=explanation.model_dump(),
    )
    db.add(doubt)
    _award_learning_xp(db, user, DOUBT_XP_REWARD, increment_doubt=True)
    db.commit()
    db.refresh(doubt)
    return serialize_doubt(doubt, xp_awarded=DOUBT_XP_REWARD)


def get_owned_doubt(db: Session, user: User, doubt_id: int) -> Optional[Doubt]:
    """Fetch a doubt strictly scoped to the authenticated user."""
    return (
        db.query(Doubt)
        .filter(Doubt.id == doubt_id, Doubt.user_id == user.id)
        .first()
    )


def list_user_doubts(
    db: Session,
    user: User,
    *,
    subject: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 30,
    offset: int = 0,
) -> Tuple[List[DoubtResponse], int]:
    """List top-level doubts belonging to the authenticated student."""
    query = db.query(Doubt).filter(
        Doubt.user_id == user.id,
        Doubt.parent_doubt_id.is_(None),
    )

    if subject and subject.strip():
        query = query.filter(func.lower(Doubt.subject) == subject.strip().lower())
    if search and search.strip():
        escaped = search.strip().lower().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.filter(func.lower(Doubt.question).like(f"%{escaped}%", escape="\\"))

    total = query.count()
    rows = (
        query.order_by(Doubt.created_at.desc(), Doubt.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [serialize_doubt(row) for row in rows], total


def get_doubt_detail(db: Session, user: User, doubt_id: int) -> Optional[DoubtDetailResponse]:
    """Return a doubt with its chronological follow-up thread and saved status."""
    doubt = get_owned_doubt(db, user, doubt_id)
    if doubt is None:
        return None

    followups = (
        db.query(Doubt)
        .filter(Doubt.parent_doubt_id == doubt.id, Doubt.user_id == user.id)
        .order_by(Doubt.created_at.asc(), Doubt.id.asc())
        .all()
    )
    is_saved = (
        db.query(SavedExplanation.id)
        .filter(SavedExplanation.user_id == user.id, SavedExplanation.doubt_id == doubt.id)
        .first()
        is not None
    )

    base = serialize_doubt(doubt)
    return DoubtDetailResponse(
        **base.model_dump(),
        is_saved=is_saved,
        followups=[serialize_doubt(item) for item in followups],
    )


def create_followup(
    db: Session,
    user: User,
    doubt_id: int,
    payload: FollowUpRequest,
) -> Optional[DoubtResponse]:
    """Generate a contextual follow-up response attached to the parent doubt."""
    parent = get_owned_doubt(db, user, doubt_id)
    if parent is None:
        return None

    # Anchor nested follow-ups to the top-level root thread for clean conversation display.
    root_id = parent.parent_doubt_id or parent.id
    root_doubt = get_owned_doubt(db, user, root_id) or parent

    existing_followups = (
        db.query(Doubt)
        .filter(Doubt.parent_doubt_id == root_doubt.id, Doubt.user_id == user.id)
        .order_by(Doubt.created_at.asc(), Doubt.id.asc())
        .all()
    )
    prior_context = [
        {
            "question": f.question,
            "simple": str((f.explanation_json or {}).get("simple", "")),
        }
        for f in existing_followups
    ]

    explanation = generate_followup_explanation(
        original_question=root_doubt.question,
        original_explanation=root_doubt.explanation_json,
        prior_followups=prior_context,
        followup_question=payload.question,
        subject=root_doubt.subject,
        difficulty=root_doubt.difficulty,
        learning_level=user.learning_level,
    )

    followup = Doubt(
        user_id=user.id,
        parent_doubt_id=root_doubt.id,
        subject=root_doubt.subject,
        topic=root_doubt.topic,
        difficulty=root_doubt.difficulty,
        question=payload.question,
        explanation_json=explanation.model_dump(),
    )
    db.add(followup)
    _award_learning_xp(db, user, FOLLOWUP_XP_REWARD, increment_doubt=False)
    db.commit()
    db.refresh(followup)
    return serialize_doubt(followup, xp_awarded=FOLLOWUP_XP_REWARD)


def save_explanation(
    db: Session,
    user: User,
    doubt_id: int,
    *,
    title: Optional[str] = None,
) -> Optional[Tuple[SavedExplanation, bool]]:
    """
    Bookmark an explanation for revision (idempotent per user & doubt).
    Returns ``(saved_entry, created)`` or ``None`` if doubt not found / not owned.
    """
    doubt = get_owned_doubt(db, user, doubt_id)
    if doubt is None:
        return None

    existing = (
        db.query(SavedExplanation)
        .filter(SavedExplanation.user_id == user.id, SavedExplanation.doubt_id == doubt.id)
        .first()
    )
    if existing is not None:
        if title and title.strip():
            existing.title = title.strip()[:180]
            db.add(existing)
            db.commit()
            db.refresh(existing)
        return existing, False

    raw_summary = ""
    if isinstance(doubt.explanation_json, dict):
        raw_summary = str(
            doubt.explanation_json.get("summary")
            or doubt.explanation_json.get("simple")
            or ""
        )
    summary_text = (raw_summary or doubt.question).strip()
    clean_title = (title or doubt.question).strip()[:180]

    saved = SavedExplanation(
        user_id=user.id,
        doubt_id=doubt.id,
        title=clean_title,
        subject=doubt.subject,
        summary_text=summary_text,
    )
    db.add(saved)
    db.commit()
    db.refresh(saved)
    return saved, True


def list_saved_explanations(
    db: Session,
    user: User,
    *,
    subject: Optional[str] = None,
) -> List[SavedExplanation]:
    """List saved explanations owned by the authenticated student."""
    query = db.query(SavedExplanation).filter(SavedExplanation.user_id == user.id)
    if subject and subject.strip():
        query = query.filter(func.lower(SavedExplanation.subject) == subject.strip().lower())
    return query.order_by(SavedExplanation.created_at.desc(), SavedExplanation.id.desc()).all()


def delete_doubt(db: Session, user: User, doubt_id: int) -> bool:
    """Delete an owned doubt and its follow-ups cleanly."""
    doubt = get_owned_doubt(db, user, doubt_id)
    if doubt is None:
        return False

    (
        db.query(Doubt)
        .filter(Doubt.parent_doubt_id == doubt.id, Doubt.user_id == user.id)
        .delete(synchronize_session=False)
    )
    (
        db.query(SavedExplanation)
        .filter(SavedExplanation.doubt_id == doubt.id, SavedExplanation.user_id == user.id)
        .delete(synchronize_session=False)
    )
    db.delete(doubt)
    db.commit()
    return True
