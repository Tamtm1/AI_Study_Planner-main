"""Validated parent inputs for the deterministic planner."""

import re
import uuid
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


def valid_clock(value: str) -> str:
    if not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", value):
        raise ValueError("Use HH:mm time")
    return value


class SubjectSelection(BaseModel):
    curriculum_variant_id: uuid.UUID | None = None
    strength_level: int | None = Field(default=None, ge=1, le=5)
    target_level: int | None = Field(default=None, ge=1, le=5)
    is_weak_subject: bool = False
    is_goal_subject: bool = False
    priority_override: int | None = Field(default=None, ge=0, le=100)


class SubjectSelectionCreate(SubjectSelection):
    subject_id: uuid.UUID


class WeeklySlot(BaseModel):
    weekday: int = Field(ge=0, le=6)
    start_time: str
    end_time: str

    @field_validator("start_time", "end_time")
    @classmethod
    def valid_time(cls, value: str) -> str:
        return valid_clock(value)

    @model_validator(mode="after")
    def ordered_times(self):
        if self.start_time >= self.end_time:
            raise ValueError("start_time must precede end_time")
        return self


class SchoolOrExtraSlot(WeeklySlot):
    subject_name: str = Field(min_length=1, max_length=255)
    subject_id: uuid.UUID | None = None


class BlockedSlot(WeeklySlot):
    label: str = Field(min_length=1, max_length=255)


class StudentSettings(BaseModel):
    sleep_start: str = "22:00"
    sleep_end: str = "06:30"
    max_daily_minutes: int = Field(default=120, ge=15, le=480)
    session_minutes: int = Field(default=30, ge=15, le=120)
    break_minutes: int = Field(default=10, ge=0, le=60)
    max_continuous_minutes: int = Field(default=60, ge=15, le=240)
    minimum_session_minutes: int = Field(default=15, ge=10, le=60)
    max_daily_sessions: int = Field(default=3, ge=1, le=8)
    max_new_units_per_subject_per_day: int = Field(default=1, ge=1, le=3)

    @field_validator("sleep_start", "sleep_end")
    @classmethod
    def valid_time(cls, value: str) -> str:
        return valid_clock(value)

    @model_validator(mode="after")
    def coherent_limits(self):
        if not self.minimum_session_minutes <= self.session_minutes <= min(
            self.max_continuous_minutes, self.max_daily_minutes
        ):
            raise ValueError("Session duration exceeds planner limits")
        if self.sleep_start == self.sleep_end:
            raise ValueError("Sleep period must have nonzero duration")
        return self


ScheduleKind = Literal["school", "extra", "availability", "blocked"]
