"""Deployment guards and credential handling must fail without exposing secrets."""

import pytest
from httpx import ASGITransport, AsyncClient
from pydantic import ValidationError

from app.core.config import Settings
from app.core.security import hash_password, verify_password
from app.main import app


def production_config(**overrides):
    values = {
        "ENVIRONMENT": "production", "APP_DEBUG": False, "DATA_BACKEND": "d1",
        "SECRET_KEY": "a" * 48, "D1_ADAPTER_SECRET": "b" * 48,
        "D1_ADAPTER_URL": "https://adapter.example.com",
        "CORS_ORIGINS": ["https://planner.example.com"],
        "FRONTEND_URL": "https://planner.example.com", "MAIL_BACKEND": "smtp", "SMTP_HOST": "smtp.example.com",
    }
    return Settings(_env_file=None, **(values | overrides))


@pytest.mark.parametrize("overrides", [
    {"SECRET_KEY": "test-secret-key-for-dev-only-change-in-production"},
    {"D1_ADAPTER_SECRET": "short-secret"},
    {"DATA_BACKEND": "sqlite"}, {"APP_DEBUG": True},
    {"D1_ADAPTER_URL": "http://adapter.example.com"},
    {"D1_ADAPTER_URL": "https://user:password@adapter.example.com"},
    {"CORS_ORIGINS": []}, {"CORS_ORIGINS": ["http://localhost:5173"]},
    {"CORS_ORIGINS": ["https://*.example.com"]},
    {"CORS_ORIGINS": ["https://planner.example.com/path"]},
    {"FRONTEND_URL": "http://planner.example.com"}, {"MAIL_BACKEND": "file"},
    {"SMTP_HOST": ""}, {"SMTP_STARTTLS": False},
])
def test_invalid_production_configuration_is_rejected(overrides):
    with pytest.raises(ValidationError):
        production_config(**overrides)


def test_production_and_staging_accept_private_d1_configuration():
    assert production_config().DATA_BACKEND == "d1"
    assert production_config(ENVIRONMENT="staging").DATA_BACKEND == "d1"


@pytest.mark.parametrize("environment", ["production", "staging"])
def test_deployment_without_email_does_not_require_smtp(environment):
    config = production_config(ENVIRONMENT=environment, MAIL_BACKEND="disabled", SMTP_HOST="", SMTP_STARTTLS=False)
    assert config.MAIL_BACKEND == "disabled"


def test_configuration_exception_does_not_display_environment_values():
    with pytest.raises(ValidationError) as raised:
        production_config(APP_DEBUG=True)
    assert "input_value" not in str(raised.value)
    assert "a" * 48 not in str(raised.value)
    assert "b" * 48 not in str(raised.value)


def test_password_suffix_is_never_silently_discarded():
    password = "a" * 72
    hashed = hash_password(password)
    assert verify_password(password, hashed)
    assert not verify_password(password + "different", hashed)
    with pytest.raises(ValueError):
        hash_password("đ" * 37)


@pytest.mark.asyncio
async def test_validation_errors_omit_credentials():
    secret_input = "must-never-appear-in-the-response" * 4
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/api/v1/auth/register", json={
            "email": "invalid", "password": secret_input, "full_name": "", "role": "parent",
        })
        assert response.status_code == 422
        assert secret_input not in response.text
        assert all("input" not in error and "ctx" not in error for error in response.json()["detail"])
