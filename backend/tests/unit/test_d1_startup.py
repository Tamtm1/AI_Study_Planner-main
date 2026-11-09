"""D1 startup must not interpret leftover SQLAlchemy URLs or load SQL drivers."""

import os
import subprocess
import sys
from pathlib import Path

import pytest


@pytest.mark.parametrize("database_url", ["https://adapter.example.com", "not-a-sqlalchemy-url"])
def test_d1_startup_ignores_legacy_database_url(database_url, tmp_path):
    backend = Path(__file__).resolve().parents[2]
    environment = {
        **os.environ,
        "PYTHONPATH": str(backend),
        "ENVIRONMENT": "production",
        "APP_DEBUG": "false",
        "DATA_BACKEND": "d1",
        "DATABASE_URL": database_url,
        "SECRET_KEY": "a" * 48,
        "D1_ADAPTER_SECRET": "b" * 48,
        "D1_ADAPTER_URL": "https://adapter.example.com",
        "FRONTEND_URL": "https://planner.example.com",
        "CORS_ORIGINS": '["https://planner.example.com"]',
        "MAIL_BACKEND": "disabled",
        "LEARNING_CONTENT_PREVIEW": "false",
        "GEMINI_API_KEY": "",
    }
    code = '''
import asyncio
from unittest.mock import AsyncMock, patch
from httpx import ASGITransport, AsyncClient

with patch("sqlalchemy.ext.asyncio.create_async_engine", side_effect=AssertionError("D1 must not create a SQL engine")):
    from app.core.database import engine, AsyncSessionLocal, get_db
    from app.main import app

assert engine is None and AsyncSessionLocal is None

async def check():
    assert [value async for value in get_db()] == [None]
    async with app.router.lifespan_context(app):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="https://test") as client:
            assert (await client.get("/health")).status_code == 200
            with patch("app.main.d1_adapter.call", new_callable=AsyncMock) as adapter:
                adapter.return_value = {"status": "ok"}
                assert (await client.get("/ready")).status_code == 200
                adapter.assert_awaited_once_with("/health", method="GET")
                adapter.side_effect = RuntimeError("D1 unavailable")
                assert (await client.get("/ready")).status_code == 503

asyncio.run(check())
'''
    result = subprocess.run(
        [sys.executable, "-c", code], cwd=tmp_path, env=environment,
        capture_output=True, text=True, timeout=30, check=False,
    )
    assert result.returncode == 0, result.stderr
