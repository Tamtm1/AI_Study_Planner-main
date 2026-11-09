import uuid
from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class GoalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    subject_id: uuid.UUID | None = None
    description: str | None = None
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    target_date: date | None = None
    weekly_hours_target: int = Field(default=5, ge=1, le=40)


class GoalStatusUpdate(BaseModel):
    status: Literal["active", "completed", "cancelled"]
