"""Task list, feedback, and action contracts for D1."""

import uuid
from datetime import date, datetime
from typing import Literal

from pydantic import AwareDatetime, BaseModel, Field, field_validator

TaskState = Literal["pending", "in_progress", "completed", "missed", "skipped", "rescheduled"]


class TaskRead(BaseModel):
    id: uuid.UUID
    plan_id: uuid.UUID
    title: str
    task_type: Literal["study", "review", "homework", "practice", "exam_prep"]
    status: TaskState
    scheduled_start: datetime
    scheduled_end: datetime
    estimated_minutes: int
    actual_minutes: int | None
    priority: int = Field(ge=1, le=5)
    subject_id: uuid.UUID | None
    subject_name: str | None
    curriculum_topic_id: uuid.UUID | None
    topic_title: str | None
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
    difficulty_rating: int | None
    confidence_rating: int | None
    feedback_note: str | None
    next_review_at: date | None
    learning_unit_id: uuid.UUID | None = None
    learning_unit_version_id: uuid.UUID | None = None
    completion_policy: Literal["legacy_self_report", "assessment_required", "activity_evidence"] = "legacy_self_report"
    learning_unit_title: str | None = None
    attempt_state: str | None = None
    latest_score: float | None = None
    mastery_status: str | None = None


class TaskStartRequest(BaseModel):
    event_id: uuid.UUID


class TaskRescheduleRequest(BaseModel):
    event_id: uuid.UUID
    scheduled_start: AwareDatetime

    @field_validator("scheduled_start")
    @classmethod
    def whole_minute(cls, value: datetime) -> datetime:
        if value.second or value.microsecond:
            raise ValueError("Choose a whole minute")
        return value


class TaskCompleteRequest(BaseModel):
    event_id: uuid.UUID
    actual_minutes: int = Field(ge=0, le=600)
    difficulty_rating: int = Field(ge=1, le=5)
    confidence_rating: int = Field(ge=1, le=5)
    feedback_note: str | None = Field(default=None, max_length=1000)


class TaskSkipRequest(BaseModel):
    event_id: uuid.UUID
    feedback_note: str | None = Field(default=None, max_length=1000)


class TaskActionRead(BaseModel):
    task_id: uuid.UUID
    status: TaskState
    idempotent: bool = False
    mastery: float | None = None
    next_review_at: date | None = None
