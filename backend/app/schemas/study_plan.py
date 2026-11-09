"""
Pydantic Schemas — Study Plan & Tasks
"""
import uuid
from datetime import date, datetime

from pydantic import BaseModel

from app.models.study_plan import PlanStatus, TaskStatus, TaskType


class StudyTaskRead(BaseModel):
    id: uuid.UUID
    title: str
    task_type: TaskType
    status: TaskStatus
    scheduled_start: datetime
    scheduled_end: datetime
    estimated_minutes: int
    priority: int
    next_review_date: date | None

    model_config = {"from_attributes": True}


class StudyTaskUpdate(BaseModel):
    status: TaskStatus | None = None
    actual_minutes: int | None = None
    difficulty_rating: int | None = None  # 1-5 (SM-2 quality score)
    feedback_note: str | None = None


class StudyPlanRead(BaseModel):
    id: uuid.UUID
    title: str
    status: PlanStatus
    start_date: date
    end_date: date
    ai_generated: bool
    tasks: list[StudyTaskRead] = []

    model_config = {"from_attributes": True}


class GeneratePlanRequest(BaseModel):
    goal_id: uuid.UUID
    start_date: date
    end_date: date
