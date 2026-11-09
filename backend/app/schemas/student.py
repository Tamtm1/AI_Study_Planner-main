"""Student profile contracts for parent-owned child records."""
import uuid
from datetime import datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from app.schemas.auth import check_password


class StudentCreate(BaseModel):
    full_name: str = Field(min_length=1, max_length=255)
    grade: int = Field(ge=6, le=9)
    timezone: str = Field(default="Asia/Ho_Chi_Minh", max_length=64)
    school_name: str | None = Field(default=None, max_length=255)

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Full name is required")
        return value

    @field_validator("timezone")
    @classmethod
    def valid_timezone(cls, value: str) -> str:
        try:
            ZoneInfo(value)
        except (ZoneInfoNotFoundError, ValueError) as exc:
            raise ValueError("Unknown timezone") from exc
        return value


class StudentUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=255)
    grade: int | None = Field(default=None, ge=6, le=9)
    timezone: str | None = Field(default=None, max_length=64)
    school_name: str | None = Field(default=None, max_length=255)

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("Full name is required")
        return value

    @field_validator("timezone")
    @classmethod
    def valid_timezone(cls, value: str | None) -> str | None:
        return StudentCreate.valid_timezone(value) if value is not None else None

    @model_validator(mode="after")
    def required_fields_cannot_be_null(self):
        for key in ("full_name", "grade", "timezone"):
            if key in self.model_fields_set and getattr(self, key) is None:
                raise ValueError(f"{key} cannot be null")
        return self


class StudentRead(BaseModel):
    id: uuid.UUID
    full_name: str
    grade: int | None
    timezone: str
    school_name: str | None
    has_login: bool
    created_at: datetime


class StudentAccountCreate(BaseModel):
    email: EmailStr
    password: str

    _check_password = field_validator("password")(check_password)


class StudentAccountRead(BaseModel):
    email: EmailStr


class StudentAccountReset(BaseModel):
    password: str

    _check_password = field_validator("password")(check_password)
