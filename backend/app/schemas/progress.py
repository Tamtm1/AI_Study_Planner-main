"""Topic and subject progress response contracts."""

import uuid
from datetime import date, datetime

from pydantic import BaseModel


class TopicProgressRead(BaseModel):
    topic_id: uuid.UUID
    subject_id: uuid.UUID
    subject_name: str
    title: str
    learning_objective: str
    order_index: int
    mastery: float | None
    sessions_count: int
    last_studied_at: datetime | None
    next_review_at: date | None
    review_due: bool
    algorithm_version: str | None = None
    mastery_status: str = "legacy_self_report"
    evidence_count: int = 0


class SubjectProgressRead(BaseModel):
    subject_id: uuid.UUID
    subject_name: str
    total_topics: int
    studied_topics: int
    average_mastery: float | None
    review_due_topics: int


class ProgressOverviewRead(BaseModel):
    student_id: uuid.UUID
    week_start: date
    week_end: date
    completion_rate: int
    planned_minutes: int
    actual_minutes: int
    subjects: list[SubjectProgressRead]
    review_due_topics: int
