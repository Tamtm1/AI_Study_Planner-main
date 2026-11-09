"""
Goal Model — Learning goals and target subjects set by parent/student
"""
import uuid
from datetime import date
from enum import Enum

from sqlalchemy import Date, ForeignKey, Index, Integer, String, Text
from sqlalchemy import Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class GoalPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class GoalStatus(str, Enum):
    ACTIVE = "active"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    PAUSED = "paused"


class Goal(Base, UUIDMixin, TimestampMixin):
    """Learning goal — e.g. 'Master Chapter 3 Math before exam on Oct 15'"""
    __tablename__ = "goals"
    __table_args__ = (
        Index("idx_goals_student_status", "student_id", "status"),
    )

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    subject_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id"), nullable=True, index=True
    )
    priority: Mapped[GoalPriority] = mapped_column(
        SAEnum(GoalPriority, name="goal_priority"), default=GoalPriority.MEDIUM
    )
    status: Mapped[GoalStatus] = mapped_column(
        SAEnum(GoalStatus, name="goal_status"), default=GoalStatus.ACTIVE, index=True
    )
    target_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    weekly_hours_target: Mapped[int] = mapped_column(Integer, default=5)

    student = relationship("Student", back_populates="goals")
    subject = relationship("Subject")
