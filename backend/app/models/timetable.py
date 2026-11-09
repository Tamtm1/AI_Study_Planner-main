"""
Timetable Models — school schedule, extra classes, unavailable time
"""
import uuid
from enum import Enum

from sqlalchemy import Boolean, ForeignKey, Index, String
from sqlalchemy import Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class DayOfWeek(str, Enum):
    MONDAY = "monday"
    TUESDAY = "tuesday"
    WEDNESDAY = "wednesday"
    THURSDAY = "thursday"
    FRIDAY = "friday"
    SATURDAY = "saturday"
    SUNDAY = "sunday"


class TimetableSlot(Base, UUIDMixin, TimestampMixin):
    """Regular school schedule slot (recurring weekly)."""
    __tablename__ = "timetable_slots"
    __table_args__ = (
        Index("idx_timetable_slots_student_type", "student_id", "slot_type"),
        Index("idx_timetable_slots_student_day", "student_id", "day_of_week"),
    )

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    day_of_week: Mapped[DayOfWeek] = mapped_column(SAEnum(DayOfWeek, name="day_of_week"), nullable=False, index=True)
    start_time: Mapped[str] = mapped_column(String(5), nullable=False)   # "07:30"
    end_time: Mapped[str] = mapped_column(String(5), nullable=False)     # "11:30"
    subject_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    slot_type: Mapped[str] = mapped_column(String(50), default="school", index=True)  # school / extra_class / unavailable

    student = relationship("Student", back_populates="timetable_slots")


class ExtraClass(Base, UUIDMixin, TimestampMixin):
    """Extra/tutoring class schedule."""
    __tablename__ = "extra_classes"
    __table_args__ = (
        Index("idx_extra_classes_student_day", "student_id", "day_of_week"),
    )

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    subject_name: Mapped[str] = mapped_column(String(255), nullable=False)
    day_of_week: Mapped[DayOfWeek] = mapped_column(SAEnum(DayOfWeek, name="day_of_week"), nullable=False)
    start_time: Mapped[str] = mapped_column(String(5), nullable=False)
    end_time: Mapped[str] = mapped_column(String(5), nullable=False)
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
