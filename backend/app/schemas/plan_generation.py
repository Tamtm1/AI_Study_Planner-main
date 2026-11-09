"""Contract for deterministic weekly plan generation."""

import uuid
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field


class PlanGenerateRequest(BaseModel):
    week_start: date


class PlanRegenerateRequest(PlanGenerateRequest):
    generation_key: uuid.UUID


class GeneratedTaskRead(BaseModel):
    id: uuid.UUID
    subject_id: uuid.UUID
    subject_name: str
    topic_id: uuid.UUID
    topic_title: str
    learning_objective: str
    start: datetime
    end: datetime
    planned_minutes: int = Field(ge=1)
    priority: int = Field(ge=1, le=5)
    reason_code: Literal[
        "WEAK_SUBJECT", "GOAL_SUBJECT", "LOW_STRENGTH", "LOW_MASTERY",
        "REVIEW_DUE", "CURRICULUM_ORDER",
    ]
    method: Literal[
        "active_recall", "worked_example", "practice_questions", "flashcards",
        "spaced_practice", "concept_map", "self_explanation",
    ] = "active_recall"
    description: str = ""
    ai_reason: str | None = None
    ai_status: Literal["generated", "fallback"] = "fallback"
    status: Literal["pending", "in_progress", "completed", "skipped", "missed", "rescheduled"] = "pending"
    learning_unit_id: uuid.UUID | None = None
    learning_unit_version_id: uuid.UUID | None = None
    completion_policy: str = "legacy_self_report"
    learning_unit_title: str | None = None


class SubjectGoalSummaryRead(BaseModel):
    subject_id: uuid.UUID
    subject_name: str
    target_minutes: int = Field(ge=0)
    scheduled_minutes: int = Field(ge=0)
    shortfall_minutes: int = Field(ge=0)


class WeeklyGoalSummaryRead(BaseModel):
    source: Literal["default", "goal", "subject_goals"]
    target_minutes: int = Field(ge=0)
    scheduled_minutes: int = Field(ge=0)
    shortfall_minutes: int = Field(ge=0)
    shortfall_reason: Literal["INSUFFICIENT_TIME", "NO_ELIGIBLE_TOPICS", "MINIMUM_SESSION", "INSUFFICIENT_STUDY_CAPACITY", "LEARNING_CONTENT_UNAVAILABLE"] | None = None
    subjects: list[SubjectGoalSummaryRead]


class GeneratedPlanRead(BaseModel):
    id: uuid.UUID
    student_id: uuid.UUID
    week_start: date
    week_end: date
    planner_version: str
    tasks: list[GeneratedTaskRead]
    total_minutes: int
    goal_summary: WeeklyGoalSummaryRead | None = None


class PlanSummaryRead(BaseModel):
    id: uuid.UUID
    student_id: uuid.UUID
    week_start: date
    week_end: date
    status: Literal["draft", "active", "completed", "archived"]
    planner_version: str
    task_count: int = Field(ge=0)
    total_minutes: int = Field(ge=0)
    created_at: datetime
