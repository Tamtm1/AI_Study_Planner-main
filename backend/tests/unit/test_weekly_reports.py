"""Report dates must be valid weeks before any private D1 request is made."""

import uuid
from types import SimpleNamespace

import pytest
from httpx import ASGITransport, AsyncClient

from app.api.deps import get_current_user
from app.core.config import settings
from app.main import app


@pytest.mark.asyncio
@pytest.mark.parametrize("endpoint", ["dashboard", "progress"])
@pytest.mark.parametrize("week", ["2026-10-06", "2026-02-30", "1900-01-01", "2101-01-03"])
async def test_invalid_report_week_never_reads_d1(monkeypatch, endpoint, week):
    monkeypatch.setattr(settings, "DATA_BACKEND", "d1")

    async def forbidden_call(*args):
        pytest.fail("Invalid report dates must be rejected before reading D1")

    monkeypatch.setattr("app.services.dashboard_service.d1_adapter.call", forbidden_call)
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=uuid.uuid4(), role="parent")
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get(f"/api/v1/students/{uuid.uuid4()}/{endpoint}", params={"week_start": week})
        assert response.status_code == 422
    finally:
        app.dependency_overrides.pop(get_current_user, None)
