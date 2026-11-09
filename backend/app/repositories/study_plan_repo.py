"""
Study Plan Repository — queries for StudyPlan and StudyTask
"""
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.study_plan import StudyPlan, StudyTask, TaskStatus
from app.repositories.base import BaseRepository


class StudyPlanRepository(BaseRepository[StudyPlan]):
    def __init__(self, db: AsyncSession):
        super().__init__(StudyPlan, db)

    async def get_by_student(self, student_id: uuid.UUID) -> list[StudyPlan]:
        result = await self.db.execute(
            select(StudyPlan)
            .where(StudyPlan.student_id == student_id)
            .options(selectinload(StudyPlan.tasks))
            .order_by(StudyPlan.created_at.desc())
        )
        return list(result.scalars().all())

    async def get_active_plan(self, student_id: uuid.UUID) -> StudyPlan | None:
        from app.models.study_plan import PlanStatus
        result = await self.db.execute(
            select(StudyPlan)
            .where(
                StudyPlan.student_id == student_id,
                StudyPlan.status == PlanStatus.ACTIVE,
            )
            .options(selectinload(StudyPlan.tasks))
        )
        return result.scalar_one_or_none()


class StudyTaskRepository(BaseRepository[StudyTask]):
    def __init__(self, db: AsyncSession):
        super().__init__(StudyTask, db)

    async def get_pending_review_tasks(self, student_id: uuid.UUID) -> list[StudyTask]:
        """Get tasks due for Spaced Repetition review today."""
        from datetime import date
        result = await self.db.execute(
            select(StudyTask)
            .join(StudyPlan)
            .where(
                StudyPlan.student_id == student_id,
                StudyTask.task_type == "review",
                StudyTask.next_review_date <= date.today(),
                StudyTask.status == TaskStatus.PENDING,
            )
        )
        return list(result.scalars().all())
