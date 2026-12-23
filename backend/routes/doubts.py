"""Protected API routes for the AI Doubt Solver and saved explanations."""

from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from backend.database.connection import get_db
from backend.database.models import User
from backend.routes.auth import get_current_user
from backend.schemas.doubt_schema import (
    DoubtCreateRequest,
    DoubtDetailResponse,
    DoubtListResponse,
    DoubtResponse,
    FollowUpRequest,
    SavedExplanationResponse,
    SaveExplanationRequest,
)
from backend.services import doubt_service
from backend.services.ai_service import (
    AIConfigurationError,
    AIRateLimitError,
    AIServiceError,
    AITimeoutError,
    AIUpstreamError,
)

router = APIRouter()


def _raise_ai_http_error(exc: AIServiceError) -> None:
    """Map typed AI service errors to honest HTTP responses without leaking internals."""
    if isinstance(exc, AIConfigurationError):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    if isinstance(exc, AIRateLimitError):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(exc),
        ) from exc
    if isinstance(exc, AITimeoutError):
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=str(exc),
        ) from exc
    if isinstance(exc, AIUpstreamError):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail="AI service encountered an unexpected error. Please try again.",
    ) from exc


@router.post(
    "/",
    response_model=DoubtResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a doubt and generate a 7-part Gemini explanation",
    responses={
        401: {"description": "Authentication required."},
        422: {"description": "Invalid doubt payload."},
        429: {"description": "Gemini rate limit or quota exceeded."},
        502: {"description": "Upstream Gemini error."},
        503: {"description": "Gemini API key not configured."},
        504: {"description": "Gemini request timed out."},
    },
)
def submit_doubt(
    payload: DoubtCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DoubtResponse:
    """Ask Gemini a structured academic doubt and persist the result for the student."""
    try:
        return doubt_service.create_doubt(db, current_user, payload)
    except AIServiceError as exc:
        _raise_ai_http_error(exc)


@router.get(
    "/",
    response_model=DoubtListResponse,
    summary="List the authenticated student's doubts",
)
def list_doubts(
    subject: Optional[str] = Query(default=None, max_length=80),
    q: Optional[str] = Query(default=None, max_length=120, description="Search keyword"),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DoubtListResponse:
    """Return paginated top-level doubts belonging solely to the authenticated user."""
    items, total = doubt_service.list_user_doubts(
        db,
        current_user,
        subject=subject,
        search=q,
        limit=limit,
        offset=offset,
    )
    return DoubtListResponse(items=items, total=total)


@router.get(
    "/saved",
    response_model=List[SavedExplanationResponse],
    summary="List the student's saved explanations",
)
def list_saved_explanations(
    subject: Optional[str] = Query(default=None, max_length=80),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[SavedExplanationResponse]:
    """Return bookmarked explanations owned by the authenticated student."""
    rows = doubt_service.list_saved_explanations(db, current_user, subject=subject)
    return [SavedExplanationResponse.model_validate(row) for row in rows]


@router.get(
    "/{doubt_id}",
    response_model=DoubtDetailResponse,
    summary="Get a doubt with its follow-up thread",
    responses={404: {"description": "Doubt not found."}},
)
def get_doubt(
    doubt_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DoubtDetailResponse:
    """Return a single doubt owned by the authenticated student along with follow-ups."""
    detail = doubt_service.get_doubt_detail(db, current_user, doubt_id)
    if detail is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doubt not found.",
        )
    return detail


@router.post(
    "/{doubt_id}/followup",
    response_model=DoubtResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Ask a contextual follow-up question on an existing doubt",
    responses={
        404: {"description": "Doubt not found."},
        429: {"description": "Gemini rate limit or quota exceeded."},
        502: {"description": "Upstream Gemini error."},
        503: {"description": "Gemini API key not configured."},
        504: {"description": "Gemini request timed out."},
    },
)
def ask_followup(
    doubt_id: int,
    payload: FollowUpRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DoubtResponse:
    """Generate and persist a follow-up explanation anchored to the student's doubt."""
    try:
        result = doubt_service.create_followup(db, current_user, doubt_id, payload)
    except AIServiceError as exc:
        _raise_ai_http_error(exc)

    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doubt not found.",
        )
    return result


@router.post(
    "/{doubt_id}/save",
    response_model=SavedExplanationResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Bookmark an explanation for revision",
    responses={404: {"description": "Doubt not found."}},
)
def save_doubt_explanation(
    doubt_id: int,
    response: Response,
    payload: Optional[SaveExplanationRequest] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SavedExplanationResponse:
    """Idempotently save a doubt explanation owned by the authenticated student."""
    result = doubt_service.save_explanation(
        db,
        current_user,
        doubt_id,
        title=payload.title if payload else None,
    )
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doubt not found.",
        )
    saved, created = result
    if not created:
        response.status_code = status.HTTP_200_OK
    return SavedExplanationResponse.model_validate(saved)


@router.delete(
    "/{doubt_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a doubt and its follow-up thread",
    responses={404: {"description": "Doubt not found."}},
)
def remove_doubt(
    doubt_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Delete a doubt owned by the authenticated student."""
    deleted = doubt_service.delete_doubt(db, current_user, doubt_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doubt not found.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
