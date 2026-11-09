"""Read-only topic and subject learning progress with SQLite dev fallback."""

import uuid
from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.models.user import User
from app.schemas.dashboard import ReportWeek
from app.schemas.progress import (
    ProgressOverviewRead,
    SubjectProgressRead,
    TopicProgressRead,
)
from app.services.dashboard_service import DashboardService
from app.services.task_service import TaskService
from app.utils.response import APIResponse, ok

router = APIRouter(prefix="/students/{student_id}/progress", tags=["Progress"])


@router.get("", response_model=APIResponse[ProgressOverviewRead])
async def progress_overview(
    student_id: uuid.UUID,
    user: Annotated[User, Depends(get_current_user)],
    week_start: Annotated[ReportWeek | None, Query()] = None,
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        today = date.today()
        ws = week_start or (today - timedelta(days=today.weekday()))
        we = ws + timedelta(days=6)
        subjs_res = await subject_progress(student_id, user, db)
        subjs = subjs_res.data or []

        from sqlalchemy import text
        res = await db.execute(text("""
            SELECT COUNT(t.id),
                   SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END),
                   COALESCE(SUM(t.estimated_minutes), 0),
                   COALESCE(SUM(t.actual_minutes), 0)
            FROM study_tasks t
            JOIN study_plans p ON p.id = t.study_plan_id
            WHERE p.student_id = :student_id
              AND substr(t.scheduled_start, 1, 10) >= :from_date
              AND substr(t.scheduled_start, 1, 10) <= :to_date
        """), {
            "student_id": str(student_id),
            "from_date": ws.isoformat(),
            "to_date": we.isoformat(),
        })
        row = res.fetchone() or (0, 0, 0, 0)
        tot, comp, planned, actual = row[0] or 0, row[1] or 0, row[2] or 0, row[3] or 0
        rate = int((comp / tot) * 100) if tot > 0 else 0

        return ok(data=ProgressOverviewRead.model_validate({
            "student_id": student_id,
            "week_start": ws,
            "week_end": we,
            "completion_rate": rate,
            "planned_minutes": planned,
            "actual_minutes": actual,
            "subjects": subjs,
            "review_due_topics": 0,
        }))
    dashboard = await DashboardService.student(str(student_id), str(user.id), week_start)
    return ok(data=ProgressOverviewRead.model_validate({
        "student_id": student_id,
        "week_start": dashboard["week_start"],
        "week_end": dashboard["week_end"],
        "completion_rate": dashboard["week"]["completion_rate"],
        "planned_minutes": dashboard["week"]["planned_minutes"],
        "actual_minutes": dashboard["week"]["actual_minutes"],
        "subjects": dashboard["subjects"],
        "review_due_topics": sum(subject["review_due_topics"] for subject in dashboard["subjects"]),
    }))


@router.get("/topics", response_model=APIResponse[list[TopicProgressRead]])
async def topic_progress(student_id: uuid.UUID, user: Annotated[User, Depends(get_current_user)]):
    if settings.DATA_BACKEND != "d1":
        return ok(data=[])
    return ok(data=await TaskService().topic_progress(str(student_id), str(user.id)))


@router.get("/subjects", response_model=APIResponse[list[SubjectProgressRead]])
async def subject_progress(
    student_id: uuid.UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import text
        res = await db.execute(text("""
            SELECT ss.subject_id, s.name
            FROM student_subjects ss
            JOIN subjects s ON s.id = ss.subject_id
            WHERE ss.student_id = :student_id
        """), {"student_id": str(student_id)})
        rows = res.fetchall()
        return ok(data=[
            SubjectProgressRead(
                subject_id=uuid.UUID(r[0]),
                subject_name=r[1],
                total_topics=15,
                studied_topics=0,
                average_mastery=0.0,
                review_due_topics=0,
            )
            for r in rows
        ])
    return ok(data=await TaskService().subject_progress(str(student_id), str(user.id)))
