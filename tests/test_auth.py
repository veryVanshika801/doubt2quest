"""Comprehensive authentication, JWT, profile, and security tests for DOUBT2QUEST.

Uses an isolated temporary SQLite database so tests never touch student data.

Run locally with:
    pytest tests/test_auth.py
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from jose import jwt
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from backend.config import get_settings
from backend.database.connection import Base, get_db
from backend.database.models import User
from backend.main import app


def _signup_payload(**overrides):
    data = {
        "full_name": "Aarav Nair",
        "email": "aarav@example.com",
        "password": "StrongPassword1",
        "confirm_password": "StrongPassword1",
        "learning_level": "undergraduate",
        "preferred_subjects": ["Mathematics", "Computer Science"],
    }
    data.update(overrides)
    return data


@pytest.fixture()
def client(tmp_path, monkeypatch):
    """Provide a FastAPI TestClient backed by a fresh temporary SQLite database."""
    # App startup would call init_db() on the real database; skip it so tests stay isolated.
    monkeypatch.setattr("backend.main.init_db", lambda: None)
    db_file = tmp_path / "auth_test.db"
    engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
        future=True,
    )

    @event.listens_for(engine, "connect")
    def _enable_fk(dbapi_conn, _rec):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON;")
        cur.close()

    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)

    def _override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client, TestingSessionLocal

    app.dependency_overrides.clear()
    engine.dispose()


# --- SIGNUP TESTS ---
def test_signup_valid_and_password_hashed(client):
    tc, SessionLocal = client
    res = tc.post("/api/auth/signup", json=_signup_payload())
    assert res.status_code == 201
    body = res.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert "password_hash" not in body["user"]
    assert body["user"]["email"] == "aarav@example.com"

    with SessionLocal() as db:
        user = db.query(User).filter(User.email == "aarav@example.com").first()
        assert user is not None
        assert user.password_hash != "StrongPassword1"
        assert user.password_hash.startswith("$2")  # bcrypt prefix
        assert user.progress is not None
        assert user.progress.total_xp == 0


def test_signup_duplicate_email_rejected(client):
    tc, _ = client
    assert tc.post("/api/auth/signup", json=_signup_payload()).status_code == 201
    dup = tc.post("/api/auth/signup", json=_signup_payload(email="AARAV@example.com"))
    assert dup.status_code == 409


@pytest.mark.parametrize(
    "override",
    [
        {"email": "not-an-email"},
        {"password": "weak", "confirm_password": "weak"},
        {"password": "alllowercase1", "confirm_password": "alllowercase1"},
        {"password": "NoDigitsHere", "confirm_password": "NoDigitsHere"},
        {"confirm_password": "DifferentPassword1"},
    ],
)
def test_signup_invalid_inputs_rejected(client, override):
    tc, _ = client
    res = tc.post("/api/auth/signup", json=_signup_payload(**override))
    assert res.status_code == 422


# --- LOGIN TESTS ---
def test_login_valid_and_generic_invalid_errors(client):
    tc, _ = client
    tc.post("/api/auth/signup", json=_signup_payload())

    ok = tc.post("/api/auth/login", json={"email": "aarav@example.com", "password": "StrongPassword1"})
    assert ok.status_code == 200
    assert ok.json()["access_token"]

    bad_pw = tc.post("/api/auth/login", json={"email": "aarav@example.com", "password": "WrongPassword1"})
    bad_email = tc.post("/api/auth/login", json={"email": "missing@example.com", "password": "StrongPassword1"})
    assert bad_pw.status_code == 401
    assert bad_email.status_code == 401
    # Must never reveal whether email or password alone failed.
    assert bad_pw.json()["detail"] == bad_email.json()["detail"]

    missing = tc.post("/api/auth/login", json={"email": "aarav@example.com"})
    assert missing.status_code == 422


def test_demo_login_creates_and_reuses_demo_student(client):
    tc, SessionLocal = client

    first = tc.post("/api/auth/demo-login", json={})
    assert first.status_code == 200
    first_body = first.json()
    assert first_body["user"]["email"] == "demo@doubt2quest.com"
    assert first_body["user"]["full_name"] == "Demo Student"
    assert first_body["access_token"]

    second = tc.post("/api/auth/demo-login", json={})
    assert second.status_code == 200
    assert second.json()["user"]["id"] == first_body["user"]["id"]

    with SessionLocal() as db:
        demo_users = db.query(User).filter(User.email == "demo@doubt2quest.com").all()
        assert len(demo_users) == 1
        assert demo_users[0].progress is not None
        assert demo_users[0].progress.total_xp == 1240


# --- JWT TESTS ---
def test_jwt_valid_invalid_expired_and_missing(client):
    tc, _ = client
    signup_res = tc.post("/api/auth/signup", json=_signup_payload())
    token = signup_res.json()["access_token"]
    user_id = signup_res.json()["user"]["id"]

    # Missing
    assert tc.get("/api/auth/me").status_code == 401
    # Invalid
    assert tc.get("/api/auth/me", headers={"Authorization": "Bearer not.a.valid.jwt"}).status_code == 401
    # Valid
    me_ok = tc.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_ok.status_code == 200
    assert "password_hash" not in me_ok.json()
    # Expired
    settings = get_settings()
    expired_payload = {
        "sub": str(user_id),
        "ver": 0,
        "iat": int((datetime.now(timezone.utc) - timedelta(hours=2)).timestamp()),
        "exp": int((datetime.now(timezone.utc) - timedelta(hours=1)).timestamp()),
    }
    expired_token = jwt.encode(expired_payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
    assert tc.get("/api/auth/me", headers={"Authorization": f"Bearer {expired_token}"}).status_code == 401


# --- PROFILE & ISOLATION TESTS ---
def test_profile_update_and_user_isolation(client):
    tc, _ = client
    u1 = tc.post("/api/auth/signup", json=_signup_payload()).json()
    u2 = tc.post(
        "/api/auth/signup",
        json=_signup_payload(full_name="Maya Rao", email="maya@example.com"),
    ).json()

    headers1 = {"Authorization": f"Bearer {u1['access_token']}"}
    headers2 = {"Authorization": f"Bearer {u2['access_token']}"}

    upd = tc.put(
        "/api/auth/me",
        headers=headers1,
        json={"full_name": "Aarav Updated", "learning_level": "postgraduate"},
    )
    assert upd.status_code == 200
    assert upd.json()["full_name"] == "Aarav Updated"
    assert upd.json()["learning_level"] == "postgraduate"

    # Second user's profile remains completely isolated and unaffected.
    u2_me = tc.get("/api/auth/me", headers=headers2)
    assert u2_me.status_code == 200
    assert u2_me.json()["full_name"] == "Maya Rao"
    assert u2_me.json()["email"] == "maya@example.com"


# --- PASSWORD CHANGE & LOGOUT ROTATION TESTS ---
def test_change_password_and_logout_invalidate_old_tokens(client):
    tc, _ = client
    signup_res = tc.post("/api/auth/signup", json=_signup_payload()).json()
    old_token = signup_res["access_token"]
    old_headers = {"Authorization": f"Bearer {old_token}"}

    # Wrong current password rejected
    bad = tc.patch(
        "/api/auth/password",
        headers=old_headers,
        json={
            "current_password": "WrongPassword1",
            "new_password": "NewStrongPassword2",
            "confirm_new_password": "NewStrongPassword2",
        },
    )
    assert bad.status_code == 400

    # Weak new password rejected
    weak = tc.patch(
        "/api/auth/password",
        headers=old_headers,
        json={
            "current_password": "StrongPassword1",
            "new_password": "weak",
            "confirm_new_password": "weak",
        },
    )
    assert weak.status_code == 422

    # Valid password change rotates session and invalidates old token
    changed = tc.patch(
        "/api/auth/password",
        headers=old_headers,
        json={
            "current_password": "StrongPassword1",
            "new_password": "NewStrongPassword2",
            "confirm_new_password": "NewStrongPassword2",
        },
    )
    assert changed.status_code == 200
    new_token = changed.json()["access_token"]

    assert tc.get("/api/auth/me", headers=old_headers).status_code == 401
    assert tc.get("/api/auth/me", headers={"Authorization": f"Bearer {new_token}"}).status_code == 200

    # Logout rotates token_version so new_token is also rejected afterwards
    out = tc.post("/api/auth/logout", headers={"Authorization": f"Bearer {new_token}"})
    assert out.status_code == 200
    assert tc.get("/api/auth/me", headers={"Authorization": f"Bearer {new_token}"}).status_code == 401


def test_forgot_password_does_not_enumerate_emails(client):
    tc, _ = client
    tc.post("/api/auth/signup", json=_signup_payload())

    known = tc.post("/api/auth/forgot-password", json={"email": "aarav@example.com"})
    unknown = tc.post("/api/auth/forgot-password", json={"email": "unknown@example.com"})
    assert known.status_code == 200
    assert unknown.status_code == 200
    assert known.json()["message"] == unknown.json()["message"]


def test_demo_login_is_disabled_in_production(client, monkeypatch):
    from types import SimpleNamespace

    tc, _ = client
    monkeypatch.setattr("backend.routes.auth.get_settings", lambda: SimpleNamespace(is_production=True))
    assert tc.post("/api/auth/demo-login", json={}).status_code == 404


def test_demo_account_cannot_be_entered_with_a_known_password(client):
    tc, _ = client
    assert tc.post("/api/auth/demo-login", json={}).status_code == 200
    res = tc.post("/api/auth/login", json={"email": "demo@doubt2quest.com", "password": "DemoAccountOnly@2026"})
    assert res.status_code == 401
