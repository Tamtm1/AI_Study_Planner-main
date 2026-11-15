"""
Application Configuration — Pydantic Settings
All environment variables are loaded from .env file
"""
from typing import List, Literal
from urllib.parse import urlsplit

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
        hide_input_in_errors=True,
    )

    # ── App ──────────────────────────────────────────
    APP_NAME: str = "AI Study Planner"
    APP_DEBUG: bool = False
    ENVIRONMENT: Literal["development", "test", "staging", "production"] = "development"
    SECRET_KEY: str = "test-secret-key-for-dev-only-change-in-production"

    # ── Database (Cloudflare D1 / SQLite Engine) ─────
    DATABASE_URL: str = "sqlite+aiosqlite:///./study_planner.db"
    DATA_BACKEND: Literal["sqlite", "d1"] = "sqlite"
    D1_ADAPTER_URL: str = ""
    D1_ADAPTER_SECRET: str = ""

    # ── JWT ──────────────────────────────────────────
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=30, ge=1, le=60)
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(default=7, ge=1, le=30)
    ALGORITHM: Literal["HS256"] = "HS256"

    # Email is opt-in. Local recovery tests can use private .eml files.
    FRONTEND_URL: str = "http://127.0.0.1:5173"
    MAIL_BACKEND: Literal["disabled", "file", "smtp"] = "disabled"
    MAIL_OUTBOX_DIR: str = ".local/mail-outbox"
    MAIL_FROM: str = "StudyPlanner <noreply@studyplanner.local>"
    SMTP_HOST: str = ""
    SMTP_PORT: int = Field(default=587, ge=1, le=65535)
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_STARTTLS: bool = True
    PASSWORD_RESET_MINUTES: int = Field(default=30, ge=5, le=60)

    # ── Gemini AI ────────────────────────────────────
    GEMINI_API_KEY: str = "AQ.Ab8RN6Iphp2TdpaJ4VmEn7EINSxIWzTadR15QSU7mYu55C7xgw"
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    GEMINI_TIMEOUT_SECONDS: int = Field(default=20, ge=10, le=60)
    LEARNING_ENGINE_ENABLED: bool = True
    LEARNING_CONTENT_PREVIEW: bool = False
    LEARNING_TUTOR_ENABLED: bool = True
    LEARNING_AUTHORING_ENABLED: bool = True
    LEARNING_TUTOR_REQUEST_LIMIT: int = Field(default=3, ge=0, le=20)

    # ── Cloudinary ───────────────────────────────────
    CLOUDINARY_CLOUD_NAME: str = "dfcfksvyl"
    CLOUDINARY_API_KEY: str = "136485191348511"
    CLOUDINARY_API_SECRET: str = "eoaHHfnUj52NFGQek8F39v96c5I"
    CLOUDINARY_FOLDER: str = "aistudyplanner"

    # ── CORS ─────────────────────────────────────────
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors(cls, v):
        if isinstance(v, str):
            import json
            return json.loads(v)
        return v

    @model_validator(mode="after")
    def deployment_settings(self):
        frontend = urlsplit(self.FRONTEND_URL)
        if (frontend.scheme not in {"http", "https"} or not frontend.hostname or frontend.username
                or frontend.password or frontend.path not in {"", "/"} or frontend.query or frontend.fragment):
            raise ValueError("FRONTEND_URL must be an HTTP origin")
        for origin in self.CORS_ORIGINS:
            parsed = urlsplit(origin)
            if (parsed.scheme not in {"http", "https"} or not parsed.hostname
                    or "*" in parsed.hostname
                    or parsed.username or parsed.password or parsed.path or parsed.query
                    or parsed.fragment):
                raise ValueError("CORS_ORIGINS must contain exact HTTP origins without paths or wildcards")
        if self.ENVIRONMENT in {"staging", "production"}:
            if self.LEARNING_CONTENT_PREVIEW:
                raise ValueError("Staging/production require LEARNING_CONTENT_PREVIEW=false")
            if not self.FRONTEND_URL.startswith("https://"):
                raise ValueError("Staging/production require an HTTPS FRONTEND_URL")
            if self.MAIL_BACKEND == "file":
                raise ValueError("File email delivery is only available locally")
            if self.MAIL_BACKEND == "smtp" and (not self.SMTP_HOST or not self.SMTP_STARTTLS):
                raise ValueError("SMTP delivery requires SMTP_HOST and SMTP_STARTTLS=true")
            if self.APP_DEBUG or self.DATA_BACKEND != "d1":
                raise ValueError("Staging/production require D1 and APP_DEBUG=false")
            for name in ("SECRET_KEY", "D1_ADAPTER_SECRET"):
                secret = getattr(self, name)
                if len(secret) < 32 or any(marker in secret.lower() for marker in (
                    "change-in-production", "change-this", "replace-with", "test-secret", "your-secret",
                )):
                    raise ValueError(f"{name} requires a private secret of at least 32 characters")
            adapter = urlsplit(self.D1_ADAPTER_URL)
            if (adapter.scheme != "https" or not adapter.hostname or adapter.username
                    or adapter.password or adapter.query or adapter.fragment
                    or adapter.path not in {"", "/"}):
                raise ValueError("D1_ADAPTER_URL must be an HTTPS origin")
            if not self.CORS_ORIGINS or any(not origin.startswith("https://") for origin in self.CORS_ORIGINS):
                raise ValueError("Staging/production require an explicit HTTPS CORS allowlist")
        return self


settings = Settings()
