"""Worker gateway authentication failures are distinct from user session failures."""

import logging

import httpx
import pytest
from fastapi import HTTPException

from app.core.config import settings
from app.core.d1_adapter import D1Adapter
from app.main import app


def configure_adapter(monkeypatch, error):
    monkeypatch.setattr(settings, "DATA_BACKEND", "d1")
    monkeypatch.setattr(settings, "D1_ADAPTER_URL", "https://adapter.example.com")
    monkeypatch.setattr(settings, "D1_ADAPTER_SECRET", "private-gateway-secret")
    monkeypatch.setattr(logging.getLogger("app"), "propagate", True)
    client_class = httpx.AsyncClient
    requests = []

    def respond(request):
        requests.append(request)
        return httpx.Response(401, json={"error": error})

    monkeypatch.setattr(httpx, "AsyncClient", lambda **kwargs: client_class(
        **kwargs, transport=httpx.MockTransport(respond),
    ))
    return requests


@pytest.mark.parametrize("path", ["/internal/auth/attempt", "/internal/users/register", "/health"])
async def test_gateway_rejection_is_service_unavailable(monkeypatch, caplog, path):
    configure_adapter(monkeypatch, "unauthorized")
    with caplog.at_level(logging.ERROR), pytest.raises(HTTPException) as raised:
        await D1Adapter().call(path)
    assert raised.value.status_code == 503
    assert raised.value.detail == "D1 adapter authentication failed"
    assert "gateway_auth_rejected" in caplog.text
    assert "private-gateway-secret" not in caplog.text


async def test_expired_refresh_session_remains_unauthorized(monkeypatch):
    configure_adapter(monkeypatch, "invalid_refresh_session")
    with pytest.raises(HTTPException) as raised:
        await D1Adapter().call("/internal/auth/session/rotate")
    assert raised.value.status_code == 401
    assert raised.value.detail == "Invalid or expired session"


async def test_register_without_session_reports_gateway_failure(monkeypatch):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="https://test") as client:
        requests = configure_adapter(monkeypatch, "unauthorized")
        response = await client.post("/api/v1/auth/register", json={
            "email": "parent@example.com", "password": "Test1234!",
            "full_name": "Test Parent", "role": "parent",
        })
    assert response.status_code == 503
    assert response.json() == {"detail": "D1 adapter authentication failed"}
    assert [request.url.path for request in requests] == ["/internal/auth/attempt"]
