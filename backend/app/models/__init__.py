"""
Models package initialization.
Exports all models so SQLAlchemy metadata knows all tables.
"""
from app.models.base import Base
from app.models.curriculum import Chapter, KnowledgePoint, Lesson, Subject, Topic
from app.models.goal import Goal, GoalPriority, GoalStatus
from app.models.student import Parent, ParentStudentLink, Student
from app.models.study_plan import (
    PlanStatus,
    StudyPlan,
    StudyTask,
    TaskHistory,
    TaskStatus,
    TaskType,
)
from app.models.timetable import DayOfWeek, ExtraClass, TimetableSlot
from app.models.user import User

__all__ = [
    "Base",
    "User",
    "Student",
    "Parent",
    "ParentStudentLink",
    "Subject",
    "Chapter",
    "Lesson",
    "Topic",
    "KnowledgePoint",
    "TimetableSlot",
    "ExtraClass",
    "DayOfWeek",
    "Goal",
    "GoalPriority",
    "GoalStatus",
    "StudyPlan",
    "StudyTask",
    "TaskHistory",
    "PlanStatus",
    "TaskStatus",
    "TaskType",
]
