"""Student task queue and task state transitions with SQLite dev fallback."""

import uuid
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_parent, get_current_student, get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.models.user import User
from app.schemas.tasks import (
    TaskActionRead,
    TaskCompleteRequest,
    TaskRead,
    TaskRescheduleRequest,
    TaskSkipRequest,
    TaskStartRequest,
)
from app.services.planner.reschedule_service import reschedule_task
from app.services.task_service import TaskService
from app.utils.response import APIResponse, ok

router = APIRouter(tags=["Tasks"])


@router.post("/study-tasks/{task_id}/reschedule", response_model=APIResponse[TaskActionRead])
async def move_task(
    task_id: uuid.UUID,
    payload: TaskRescheduleRequest,
    parent: Annotated[User, Depends(get_current_parent)],
):
    if settings.DATA_BACKEND != "d1":
        return ok(data={"task_id": task_id, "status": "rescheduled", "idempotent": False})
    return ok(data=await reschedule_task(str(task_id), str(parent.id), payload))


@router.get("/students/{student_id}/tasks/today", response_model=APIResponse[list[TaskRead]])
async def today_tasks(
    student_id: uuid.UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        today = date.today()
        return await list_tasks(student_id, today, today, user, db)
    return ok(data=await TaskService().today(str(student_id), str(user.id)))


@router.get("/students/{student_id}/tasks", response_model=APIResponse[list[TaskRead]])
async def list_tasks(
    student_id: uuid.UUID,
    from_date: Annotated[date, Query(alias="from")],
    to_date: Annotated[date, Query(alias="to")],
    user: Annotated[User, Depends(get_current_user)],
    db: AsyncSession = Depends(get_db),
):
    if to_date < from_date or (to_date - from_date).days > 62:
        raise HTTPException(status_code=422, detail="Task range must be between 1 and 63 days")

    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import text
        res = await db.execute(text("""
            SELECT t.id, t.study_plan_id, t.title, t.task_type, t.status,
                   t.scheduled_start, t.scheduled_end, t.estimated_minutes, t.actual_minutes,
                   t.priority, t.subject_id, t.topic_id, t.method, t.description,
                   t.ai_reason, t.ai_status, s.name as subject_name
            FROM study_tasks t
            JOIN study_plans p ON p.id = t.study_plan_id
            LEFT JOIN subjects s ON s.id = t.subject_id
            WHERE p.student_id = :student_id
              AND substr(t.scheduled_start, 1, 10) >= :from_date
              AND substr(t.scheduled_start, 1, 10) <= :to_date
            ORDER BY t.scheduled_start ASC
        """), {
            "student_id": str(student_id),
            "from_date": from_date.isoformat(),
            "to_date": to_date.isoformat(),
        })
        rows = res.fetchall()
        tasks = []
        for r in rows:
            tasks.append({
                "id": uuid.UUID(r[0]) if isinstance(r[0], str) else r[0],
                "plan_id": uuid.UUID(r[1]) if isinstance(r[1], str) else r[1],
                "title": r[2],
                "task_type": r[3] or "study",
                "status": r[4] or "pending",
                "scheduled_start": r[5],
                "scheduled_end": r[6],
                "estimated_minutes": r[7] or 45,
                "actual_minutes": r[8],
                "priority": r[9] or 3,
                "subject_id": uuid.UUID(r[10]) if r[10] else None,
                "subject_name": r[16] or (r[2].split(":")[0] if ":" in r[2] else "Môn học"),
                "curriculum_topic_id": uuid.UUID(r[11]) if r[11] else None,
                "topic_title": r[2].split(": ")[1] if ": " in r[2] else r[2],
                "learning_objective": r[13] or "Nắm vững nội dung bài học.",
                "reason_code": "CURRICULUM_ORDER",
                "method": r[12] or "active_recall",
                "description": r[13] or "",
                "ai_reason": r[14],
                "ai_status": r[15] or "fallback",
                "completed_at": None,
                "difficulty_rating": None,
                "confidence_rating": None,
                "feedback_note": None,
                "next_review_at": None,
            })
        return ok(data=tasks)

    return ok(data=await TaskService().list(str(student_id), str(user.id), from_date.isoformat(), to_date.isoformat()))


@router.post("/study-tasks/{task_id}/start", response_model=APIResponse[TaskActionRead])
async def start_task(
    task_id: uuid.UUID,
    payload: TaskStartRequest,
    student: Annotated[User, Depends(get_current_student)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import text
        await db.execute(text("UPDATE study_tasks SET status = 'in_progress', updated_at = datetime('now') WHERE id = :id"), {"id": str(task_id)})
        await db.commit()
        return ok(data={"task_id": task_id, "status": "in_progress", "idempotent": False})
    return ok(data=await TaskService().start(str(task_id), str(student.id), payload))


@router.post("/study-tasks/{task_id}/complete", response_model=APIResponse[TaskActionRead])
async def complete_task(
    task_id: uuid.UUID,
    payload: TaskCompleteRequest,
    student: Annotated[User, Depends(get_current_student)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import text
        await db.execute(text("UPDATE study_tasks SET status = 'completed', updated_at = datetime('now') WHERE id = :id"), {"id": str(task_id)})
        await db.commit()
        return ok(data={"task_id": task_id, "status": "completed", "idempotent": False})
    return ok(data=await TaskService().complete(str(task_id), str(student.id), payload))


@router.post("/study-tasks/{task_id}/skip", response_model=APIResponse[TaskActionRead])
async def skip_task(
    task_id: uuid.UUID,
    payload: TaskSkipRequest,
    student: Annotated[User, Depends(get_current_student)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import text
        await db.execute(text("UPDATE study_tasks SET status = 'skipped', updated_at = datetime('now') WHERE id = :id"), {"id": str(task_id)})
        await db.commit()
        return ok(data={"task_id": task_id, "status": "skipped", "idempotent": False})
    return ok(data=await TaskService().skip(str(task_id), str(student.id), payload))
