"""Regression: Gemini rejects request deadlines below ten seconds."""

import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_gemini_timeout_rejects_api_invalid_deadline():
    with pytest.raises(ValidationError):
        Settings(_env_file=None, GEMINI_TIMEOUT_SECONDS=8)
    assert Settings(_env_file=None, GEMINI_TIMEOUT_SECONDS=20).GEMINI_TIMEOUT_SECONDS == 20


def test_local_content_preview_is_opt_in():
    assert Settings(_env_file=None, ENVIRONMENT="development").LEARNING_CONTENT_PREVIEW is False
    assert Settings(_env_file=None, ENVIRONMENT="test").LEARNING_CONTENT_PREVIEW is False
    assert Settings(_env_file=None, ENVIRONMENT="development", LEARNING_CONTENT_PREVIEW=True).LEARNING_CONTENT_PREVIEW is True
