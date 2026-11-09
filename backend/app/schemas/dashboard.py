"""Dashboard snapshots derived from D1 task and learning progress data."""

import uuid
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, Field

from app.schemas.progress import SubjectProgressRead, TopicProgressRead
from app.schemas.student import StudentRead


def validate_report_week(value: date) -> date:
    if value.weekday() != 0 or not 2000 <= value.year <= 2100:
        raise ValueError("week_start must be a Monday between 2000 and 2100")
    return value


ReportWeek = Annotated[date, AfterValidator(validate_report_week)]


class DashboardWeekRead(BaseModel):
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    pending_tasks: int
    missed_tasks: int
    skipped_tasks: int
    planned_minutes: int
    actual_minutes: int
    completion_rate: int


class DashboardDayRead(BaseModel):
    date: date
    total_tasks: int
    completed_tasks: int
    skipped_tasks: int
    planned_minutes: int
    actual_minutes: int


class DashboardTaskRead(BaseModel):
    id: uuid.UUID
    plan_id: uuid.UUID
    title: str
    task_type: Literal["study", "review", "homework", "practice", "exam_prep"]
    status: Literal["pending", "in_progress", "completed", "missed", "skipped", "rescheduled"]
    scheduled_start: datetime
    scheduled_end: datetime
    estimated_minutes: int
    actual_minutes: int | None
    priority: int
    subject_id: uuid.UUID | None
    subject_name: str | None
    curriculum_topic_id: uuid.UUID | None
    topic_title: str | None
    learning_unit_title: str | None = None
    learning_objective: str | None
    reason_code: str | None
    method: Literal[
        "active_recall", "worked_example", "practice_questions", "flashcards",
        "spaced_practice", "concept_map", "self_explanation",
    ]
    description: str
    ai_reason: str | None
    ai_status: Literal["generated", "fallback"]
    completed_at: datetime | None


class DashboardRecentActivityRead(BaseModel):
    id: uuid.UUID
    title: str
    subject_name: str | None
    actual_minutes: int | None
    estimated_minutes: int
    completed_at: datetime | None
    difficulty_rating: int | None
    confidence_rating: int | None
    feedback_note: str | None


class StudentDashboardRead(BaseModel):
    student: StudentRead
    timezone: str
    today: date
    week_start: date
    week_end: date
    week: DashboardWeekRead
    daily: list[DashboardDayRead]
    today_tasks: list[DashboardTaskRead]
    upcoming_tasks: list[DashboardTaskRead] = Field(default_factory=list)
    subjects: list[SubjectProgressRead]
    review_due_topics: list[TopicProgressRead]
    recent_activity: list[DashboardRecentActivityRead]


class ParentDashboardRead(BaseModel):
    students: list[StudentDashboardRead]
