"""Recovery does not enumerate accounts or expose tokens; password changes revoke access."""

import hashlib
import os
import re
import uuid
from email import policy
from email.parser import BytesParser

import pytest
from fastapi import HTTPException
from httpx import ASGITransport, AsyncClient

from app.core.config import settings
from app.core.d1_adapter import d1_adapter
from app.core.security import create_access_token
from app.main import app
from app.services.password_service import PasswordService


@pytest.mark.asyncio
async def test_disabled_email_does_not_create_reset_tokens_or_send_mail(monkeypatch):
    monkeypatch.setattr(settings, "MAIL_BACKEND", "disabled")

    async def unexpected_call(*args, **kwargs):
        raise AssertionError("Disabled recovery must not access D1 or create a token")

    def unexpected_delivery(*args, **kwargs):
        raise AssertionError("Disabled recovery must not send email")

    monkeypatch.setattr(d1_adapter, "call", unexpected_call)
    monkeypatch.setattr("app.services.password_service._deliver", unexpected_delivery)
    with pytest.raises(HTTPException) as raised:
        await PasswordService().forgot("parent@example.com")
    assert raised.value.status_code == 503


@pytest.mark.asyncio
async def test_forgot_is_generic_and_only_delivers_for_active_parents(monkeypatch, tmp_path):
    monkeypatch.setattr(settings, "DATA_BACKEND", "d1")
    monkeypatch.setattr(settings, "ENVIRONMENT", "test")
    monkeypatch.setattr(settings, "MAIL_BACKEND", "file")
    monkeypatch.setattr(settings, "MAIL_OUTBOX_DIR", str(tmp_path / "outbox"))
    monkeypatch.setattr(settings, "FRONTEND_URL", "http://127.0.0.1:5173")
    created = []

    async def call(path, payload):
        if path == "/internal/auth/attempt":
            return {}
        if path.endswith("by-email"):
            email = payload["email"]
            if email.startswith("missing"):
                raise HTTPException(status_code=404)
            return {"id": str(uuid.uuid4()), "email": email,
                    "role": "student" if email.startswith("student") else "parent",
                    "is_active": not email.startswith("inactive")}
        assert path.endswith("create-reset")
        created.append(payload)
        return {"id": payload["id"]}

    monkeypatch.setattr(d1_adapter, "call", call)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        responses = [await client.post("/api/v1/auth/forgot-password", json={"email": f"{kind}@example.com"})
                     for kind in ("parent", "student", "inactive", "missing")]
    assert all(response.status_code == 202 for response in responses)
    assert all(response.json() == responses[0].json() for response in responses)
    assert len(created) == 1
    files = list((tmp_path / "outbox").glob("*.eml"))
    assert len(files) == 1
    # Windows exposes no POSIX owner/group permission bits; enforce these on Linux/macOS.
    if os.name != "nt":
        assert files[0].stat().st_mode & 0o777 == 0o600
    mail = BytesParser(policy=policy.default).parsebytes(files[0].read_bytes())
    assert mail["To"] == "parent@example.com"
    token = re.search(r"/reset-password#token=([\w-]+)", mail.get_content()).group(1)
    assert created[0]["token_hash"] == hashlib.sha256(token.encode()).hexdigest()
    assert token not in str(created) and token not in responses[0].text


@pytest.mark.asyncio
async def test_old_access_token_is_immediately_invalid_after_password_change(monkeypatch):
    monkeypatch.setattr(settings, "DATA_BACKEND", "d1")
    user_id = uuid.uuid4()

    async def call(path, payload):
        assert path == "/internal/users/by-id"
        return {"id": str(user_id), "email": "parent@example.com", "full_name": "Parent", "role": "parent",
                "is_active": True, "auth_version": 1, "phone": None,
                "created_at": "2026-10-04T00:00:00", "updated_at": "2026-10-04T00:00:00"}

    monkeypatch.setattr(d1_adapter, "call", call)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        old = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {create_access_token(user_id, auth_version=0)}"})
        current = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {create_access_token(user_id, auth_version=1)}"})
    assert old.status_code == 401
    assert current.status_code == 200
    assert "auth_version" not in current.json()["data"]


@pytest.mark.asyncio
async def test_malformed_reset_link_and_long_password_never_reach_adapter(monkeypatch):
    async def call(*args, **kwargs):
        raise AssertionError("Invalid recovery input must fail before D1")

    monkeypatch.setattr(d1_adapter, "call", call)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        for payload in ({"token": "invalid", "new_password": "Valid1234!"},
                        {"token": "a" * 43, "new_password": "đ" * 37}):
            response = await client.post("/api/v1/auth/reset-password", json=payload)
            assert response.status_code == 422
            assert all("input" not in error for error in response.json()["detail"])
