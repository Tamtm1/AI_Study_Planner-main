"""Public contract for a read-only weekly slot preview."""

import uuid
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field


class PreviewWindow(BaseModel):
    start: datetime
    end: datetime
    minutes: int = Field(ge=1)


class DayPreviewRead(BaseModel):
    date: date
    free_windows: list[PreviewWindow]
    slots: list[PreviewWindow]
    planned_minutes: int = Field(ge=0)


class PreviewSubjectGoalRead(BaseModel):
    subject_id: uuid.UUID
    subject_name: str
    target_minutes: int = Field(ge=0)


class WeeklyPreviewRead(BaseModel):
    student_id: uuid.UUID
    timezone: str
    week_start: date
    week_end: date
    status: Literal["ready", "no_valid_slots"]
    reason_code: Literal["NO_VALID_SLOTS"] | None
    days: list[DayPreviewRead]
    total_slots: int = Field(ge=0)
    total_minutes: int = Field(ge=0)
    theoretical_minutes: int = Field(ge=0)
    feasible_minutes: int = Field(ge=0)
    input_revision: int = Field(ge=0)
    goal_source: Literal["default", "goal", "subject_goals"]
    weekly_target_minutes: int = Field(ge=0)
    weekly_capacity_minutes: int = Field(ge=0)
    weekly_shortfall_minutes: int = Field(ge=0)
    subject_goals: list[PreviewSubjectGoalRead]
