"""
Study Plan + Study Session + Task Models
"""
import uuid
from datetime import date, datetime
from enum import Enum

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy import Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class PlanStatus(str, Enum):
    DRAFT = "draft"
    ACTIVE = "active"
    COMPLETED = "completed"
    ARCHIVED = "archived"


class TaskStatus(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    MISSED = "missed"
    SKIPPED = "skipped"
    RESCHEDULED = "rescheduled"


class TaskType(str, Enum):
    STUDY = "study"          # New learning
    REVIEW = "review"        # Spaced repetition review
    HOMEWORK = "homework"
    PRACTICE = "practice"
    EXAM_PREP = "exam_prep"


class StudyPlan(Base, UUIDMixin, TimestampMixin):
    """Generated AI-driven study plan for a student."""
    __tablename__ = "study_plans"
    __table_args__ = (
        Index("idx_study_plans_student_start", "student_id", "start_date"),
        Index("idx_study_plans_student_status", "student_id", "status"),
    )

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    goal_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("goals.id"), nullable=True
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[PlanStatus] = mapped_column(
        SAEnum(PlanStatus, name="plan_status"), default=PlanStatus.DRAFT
    )
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    ai_generated: Mapped[bool] = mapped_column(Boolean, default=True)
    generation_notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    student = relationship("Student", back_populates="study_plans")
    goal = relationship("Goal")
    tasks = relationship("StudyTask", back_populates="study_plan", cascade="all, delete-orphan")


class StudyTask(Base, UUIDMixin, TimestampMixin):
    """Individual task within a study plan."""
    __tablename__ = "study_tasks"
    __table_args__ = (
        Index("idx_study_tasks_plan_start", "study_plan_id", "scheduled_start"),
        Index("idx_study_tasks_plan_status", "study_plan_id", "status"),
    )

    study_plan_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("study_plans.id", ondelete="CASCADE"), nullable=False, index=True
    )
    lesson_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("lessons.id"), nullable=True, index=True
    )
    topic_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("topics.id"), nullable=True, index=True
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    task_type: Mapped[TaskType] = mapped_column(SAEnum(TaskType, name="task_type"), default=TaskType.STUDY)
    status: Mapped[TaskStatus] = mapped_column(SAEnum(TaskStatus, name="task_status"), default=TaskStatus.PENDING, index=True)
    scheduled_start: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    scheduled_end: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=45)
    actual_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    priority: Mapped[int] = mapped_column(Integer, default=3)   # 1-5

    # SM-2 Spaced Repetition fields
    sm2_interval: Mapped[int] = mapped_column(Integer, default=1)         # days until next review
    sm2_repetitions: Mapped[int] = mapped_column(Integer, default=0)
    sm2_ease_factor: Mapped[float] = mapped_column(Float, default=2.5)
    next_review_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    study_plan = relationship("StudyPlan", back_populates="tasks")
    lesson = relationship("Lesson")
    topic = relationship("Topic")
    histories = relationship("TaskHistory", back_populates="task")


class TaskHistory(Base, UUIDMixin, TimestampMixin):
    """Records each task execution event with feedback."""
    __tablename__ = "task_histories"

    task_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("study_tasks.id", ondelete="CASCADE"), nullable=False
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("students.id", ondelete="CASCADE"), nullable=False
    )
    status: Mapped[TaskStatus] = mapped_column(SAEnum(TaskStatus, name="task_status"), nullable=False)
    actual_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    difficulty_rating: Mapped[int | None] = mapped_column(Integer, nullable=True)  # 1-5 (SM-2 quality)
    feedback_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    task = relationship("StudyTask", back_populates="histories")
    student = relationship("Student", back_populates="task_histories")
