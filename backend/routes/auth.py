```python
"""Secure authentication and user profile routes for DOUBT2QUEST."""

from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.config import get_settings
from backend.database.connection import get_db
from backend.database.models import User, UserProgress
from backend.services.progress_service import level_for_xp
from backend.schemas.auth_schema import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    ProfileUpdateRequest,
    SignupRequest,
    TokenResponse,
    UserResponse,
)

router = APIRouter()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
bearer_scheme = HTTPBearer(
    auto_error=False,
    description="Provide your JWT access token returned from /api/auth/login or /api/auth/signup.",
)

REMEMBER_ME_MINUTES = 60 * 24 * 7  # 7 days

# Verified against when the email is unknown so login timing does not reveal which emails exist.
_DUMMY_HASH = pwd_context.hash("timing-equaliser-not-a-real-password")


def hash_password(plain_password: str) -> str:
    """Hash a plain-text password with bcrypt."""
    return pwd_context.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plain-text password against its stored bcrypt hash."""
    return pwd_context.verify(plain_password, password_hash)


def create_access_token(
    user_id: int,
    token_version: int,
    expires_delta_minutes: Optional[int] = None,
) -> tuple[str, int]:
    """Create a signed JWT access token bound to the user's current token_version."""
    settings = get_settings()
    ttl_minutes = expires_delta_minutes or settings.access_token_expire_minutes
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=ttl_minutes)
    payload = {
        "sub": str(user_id),
        "ver": token_version,
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    encoded = jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
    return encoded, ttl_minutes


def _unauthorized(detail: str = "Could not validate credentials.") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """
    Reusable authentication dependency for all protected DOUBT2QUEST API routes.
    Validates JWT signature, expiration, active status, and token_version.
    """
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise _unauthorized("Authentication token required.")

    settings = get_settings()
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        sub = payload.get("sub")
        token_ver = payload.get("ver")
        if sub is None or token_ver is None:
            raise _unauthorized("Invalid authentication token payload.")
        user_id = int(sub)
    except (JWTError, ValueError, TypeError):
        raise _unauthorized("Invalid or expired authentication token.")

    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise _unauthorized("Account not found.")
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This student account has been disabled.",
        )
    if not isinstance(token_ver, int) or isinstance(token_ver, bool) or user.token_version != token_ver:
        raise _unauthorized("Session is no longer valid. Please log in again.")

    return user


def _build_token_response(user: User, remember_me: bool = False) -> TokenResponse:
    ttl = REMEMBER_ME_MINUTES if remember_me else None
    token, expires_in = create_access_token(
        user_id=user.id,
        token_version=user.token_version,
        expires_delta_minutes=ttl,
    )
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in_minutes=expires_in,
        user=UserResponse.model_validate(user),
    )


@router.post(
    "/signup",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new student account",
    responses={
        409: {"description": "An account with this email already exists."},
        422: {"description": "Validation error in signup payload."},
    },
)
def signup(payload: SignupRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Create a student account, initialize UserProgress, and return a signed JWT."""
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        learning_level=payload.learning_level,
        preferred_subjects=payload.preferred_subjects,
        is_active=True,
        token_version=0,
    )
    db.add(user)
    try:
        db.flush()
        db.add(UserProgress(user_id=user.id, total_xp=0, level=1, current_streak=0, best_streak=0))
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    return _build_token_response(user, remember_me=False)


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Authenticate and receive a JWT access token",
    responses={401: {"description": "Invalid email or password."}},
)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Authenticate student credentials without revealing whether email or password failed."""
    user = db.query(User).filter(User.email == payload.email).first()
    password_ok = verify_password(payload.password, user.password_hash if user else _DUMMY_HASH)
    if user is None or not password_ok:
        raise _unauthorized("Invalid email or password.")
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This student account has been disabled.",
        )

    return _build_token_response(user, remember_me=payload.remember_me)


@router.post(
    "/demo-login",
    response_model=TokenResponse,
    summary="Open the shared demo student account (development only)",
)
def demo_login(db: Session = Depends(get_db)) -> TokenResponse:
    """
    Create or reuse a shared demo student and issue a normal JWT.
    This endpoint is deliberately disabled in production.
    """
    settings = get_settings()
    if settings.is_production:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Demo access is not available.",
        )

    demo_email = "demo@doubt2quest.com"
    user = db.query(User).filter(User.email == demo_email).first()

    if user is None:
        user = User(
            full_name="Demo Student",
            email=demo_email,
            # Entered only through the demo endpoint: the password is random and never shown,
            # so nobody can sign in to the shared demo account with a known password.
            password_hash=hash_password(secrets.token_urlsafe(24)),
            learning_level="undergraduate",
            preferred_subjects=["Mathematics", "Computer Science", "Physics"],
            is_active=True,
            token_version=0,
        )
        db.add(user)
        db.flush()
        db.add(
            UserProgress(
                user_id=user.id,
                total_xp=1240,
                level=level_for_xp(1240),
                current_streak=6,
                best_streak=8,
            )
        )
        db.commit()
        db.refresh(user)

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The demo account is currently unavailable.",
        )

    return _build_token_response(user, remember_me=False)


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get the authenticated student's profile",
    responses={401: {"description": "Missing, invalid, or expired Bearer token."}},
)
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    """Return the authenticated student's safe profile (never exposes password_hash)."""
    return UserResponse.model_validate(current_user)


@router.put(
    "/me",
    response_model=UserResponse,
    summary="Update the authenticated student's profile",
    responses={401: {"description": "Missing, invalid, or expired Bearer token."}},
)
def update_me(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Update profile fields and notification preferences strictly for the authenticated user."""
    if payload.full_name is not None:
        current_user.full_name = payload.full_name
    if payload.learning_level is not None:
        current_user.learning_level = payload.learning_level
    if payload.preferred_subjects is not None:
        current_user.preferred_subjects = payload.preferred_subjects
    if payload.notify_daily_quest is not None:
        current_user.notify_daily_quest = payload.notify_daily_quest
    if payload.notify_weak_topics is not None:
        current_user.notify_weak_topics = payload.notify_weak_topics
    if payload.notify_weekly_digest is not None:
        current_user.notify_weekly_digest = payload.notify_weekly_digest

    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)


@router.patch(
    "/password",
    response_model=TokenResponse,
    summary="Change password and rotate active JWT sessions",
    responses={
        400: {"description": "Current password is incorrect or new password is invalid."},
        401: {"description": "Missing, invalid, or expired Bearer token."},
    },
)
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Verify current password, store new bcrypt hash, invalidate old JWTs, and return a fresh JWT."""
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    current_user.password_hash = hash_password(payload.new_password)
    current_user.token_version += 1
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return _build_token_response(current_user, remember_me=False)


@router.post(
    "/logout",
    response_model=MessageResponse,
    summary="Log out current student session",
)
def logout(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> MessageResponse:
    """
    Invalidate previously issued JWTs by incrementing token_version when a valid Bearer token
    is supplied, and instruct the client to clear its stored token.
    """
    if credentials is not None and credentials.credentials:
        settings = get_settings()
        try:
            payload = jwt.decode(
                credentials.credentials,
                settings.jwt_secret_key,
                algorithms=[settings.jwt_algorithm],
            )
            user_id = int(payload.get("sub"))
            token_ver = payload.get("ver")
            user = db.query(User).filter(User.id == user_id).first()
            if (
                user is not None
                and isinstance(token_ver, int)
                and not isinstance(token_ver, bool)
                and user.token_version == token_ver
            ):
                user.token_version += 1
                db.add(user)
                db.commit()
                return MessageResponse(
                    message="Logged out successfully.",
                    detail_note="Token version rotated server-side and client must discard the stored JWT.",
                )
        except (JWTError, ValueError, TypeError):
            pass

    return MessageResponse(
        message="Logged out. Remove the stored access token on the client.",
        detail_note="No active Bearer token was rotated server-side (stateless token already cleared or expired).",
    )


@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    summary="Request password reset instructions (honest dev-mode response)",
)
def forgot_password(_payload: ForgotPasswordRequest) -> MessageResponse:
    """
    Always return the same generic message to prevent email enumeration.
    Email delivery is not configured in this local prototype.
    """
    return MessageResponse(
        message=(
            "If an account exists for that email address, reset instructions would be sent. "
            "Email delivery is not configured in this local development environment."
        ),
        detail_note=(
            "Remaining setup required: configure an SMTP/email provider and signed one-time "
            "reset tokens before enabling self-service password resets in production."
        ),
    )
```