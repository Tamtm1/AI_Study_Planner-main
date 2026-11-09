"""
Student & Parent Models
"""
import uuid

from sqlalchemy import ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class Student(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "students"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True
    )
    grade: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)        # Grade 6-9 (THCS)
    school_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    learning_style: Mapped[str | None] = mapped_column(String(50), nullable=True)  # visual/auditory/kinesthetic
    daily_study_hours: Mapped[int] = mapped_column(Integer, default=2)        # preferred hours per day
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Relationships
    user = relationship("User", back_populates="student_profile")
    parent_links = relationship("ParentStudentLink", back_populates="student")
    timetable_slots = relationship("TimetableSlot", back_populates="student")
    goals = relationship("Goal", back_populates="student")
    study_plans = relationship("StudyPlan", back_populates="student")
    task_histories = relationship("TaskHistory", back_populates="student")

    def __repr__(self) -> str:
        return f"<Student id={self.id} grade={self.grade}>"


class Parent(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "parents"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True
    )
    relationship_type: Mapped[str | None] = mapped_column(String(50), nullable=True)  # father/mother/guardian

    # Relationships
    user = relationship("User", back_populates="parent_profile")
    student_links = relationship("ParentStudentLink", back_populates="parent")

    def __repr__(self) -> str:
        return f"<Parent id={self.id}>"


class ParentStudentLink(Base, UUIDMixin, TimestampMixin):
    """Many-to-many: Parent ↔ Student (one parent can manage multiple students)"""
    __tablename__ = "parent_student_links"
    __table_args__ = (
        Index("idx_parent_student_links_composite", "parent_id", "student_id"),
    )

    parent_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("parents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )

    parent = relationship("Parent", back_populates="student_links")
    student = relationship("Student", back_populates="parent_links")
