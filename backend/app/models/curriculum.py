"""
Curriculum Models — Subject → Chapter → Lesson → Topic → Knowledge
Structured per proposal Section 5.2
"""
import uuid

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class Subject(Base, UUIDMixin, TimestampMixin):
    """E.g. Mathematics, Physics, Literature"""
    __tablename__ = "subjects"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    grade: Mapped[int] = mapped_column(Integer, nullable=False, index=True)   # 6, 7, 8, 9
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    chapters = relationship("Chapter", back_populates="subject")


class Chapter(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "chapters"

    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=0)

    subject = relationship("Subject", back_populates="chapters")
    lessons = relationship("Lesson", back_populates="chapter")


class Lesson(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "lessons"

    chapter_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("chapters.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=0)
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=45)  # estimated study time
    gemini_analyzed: Mapped[bool] = mapped_column(Boolean, default=False)

    chapter = relationship("Chapter", back_populates="lessons")
    topics = relationship("Topic", back_populates="lesson")


class Topic(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "topics"

    lesson_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("lessons.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    order_index: Mapped[int] = mapped_column(Integer, default=0)

    lesson = relationship("Lesson", back_populates="topics")
    knowledge_points = relationship("KnowledgePoint", back_populates="topic")


class KnowledgePoint(Base, UUIDMixin, TimestampMixin):
    """Atomic knowledge unit — used by Spaced Repetition."""
    __tablename__ = "knowledge_points"

    topic_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("topics.id", ondelete="CASCADE"), nullable=False, index=True
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    difficulty: Mapped[int] = mapped_column(Integer, default=3)  # 1-5 scale

    topic = relationship("Topic", back_populates="knowledge_points")
