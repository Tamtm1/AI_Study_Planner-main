"""First D1 goal command/query, scoped to a parent's linked child with SQLite dev fallback."""
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_parent, get_current_user
from app.core.config import settings
from app.core.d1_adapter import d1_adapter
from app.core.database import get_db
from app.models.goal import Goal, GoalPriority, GoalStatus
from app.models.user import User
from app.schemas.goal import GoalCreate, GoalStatusUpdate
from app.utils.response import ok

router = APIRouter(prefix="/students/{student_id}/goals", tags=["Goals"])


@router.post("", status_code=201)
async def create_goal(
    student_id: uuid.UUID,
    payload: GoalCreate,
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        goal = Goal(
            student_id=student_id,
            title=payload.title,
            description=payload.description,
            subject_id=payload.subject_id,
            priority=GoalPriority(payload.priority),
            target_date=payload.target_date,
            weekly_hours_target=payload.weekly_hours_target,
            status=GoalStatus.ACTIVE,
        )
        db.add(goal)
        await db.commit()
        return ok(data={
            "id": str(goal.id),
            "student_id": str(student_id),
            "title": goal.title,
            "description": goal.description,
            "subject_id": str(goal.subject_id) if goal.subject_id else None,
            "priority": goal.priority.value if hasattr(goal.priority, "value") else str(goal.priority),
            "status": goal.status.value if hasattr(goal.status, "value") else str(goal.status),
            "target_date": goal.target_date.isoformat() if goal.target_date else None,
            "weekly_hours_target": goal.weekly_hours_target,
            "created_at": goal.created_at.isoformat() if goal.created_at else None,
        }, message="Goal created")

    data = await d1_adapter.call("/internal/goals/create", {
        "id": str(uuid.uuid4()),
        "student_id": str(student_id),
        "actor_id": str(parent.id),
        **payload.model_dump(mode="json"),
    })
    return ok(data=data, message="Goal created")


@router.get("")
async def list_goals(
    student_id: uuid.UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        stmt = select(Goal).where(Goal.student_id == student_id)
        res = await db.execute(stmt)
        goals = []
        for g in res.scalars().all():
            goals.append({
                "id": str(g.id),
                "student_id": str(g.student_id),
                "title": g.title,
                "description": g.description,
                "subject_id": str(g.subject_id) if g.subject_id else None,
                "priority": g.priority.value if hasattr(g.priority, "value") else str(g.priority),
                "status": g.status.value if hasattr(g.status, "value") else str(g.status),
                "target_date": g.target_date.isoformat() if g.target_date else None,
                "weekly_hours_target": g.weekly_hours_target,
                "created_at": g.created_at.isoformat() if g.created_at else None,
            })
        return ok(data=goals)

    data = await d1_adapter.call("/internal/goals/list", {
        "student_id": str(student_id),
        "actor_id": str(user.id),
    })
    return ok(data=data["goals"])


@router.get("/{goal_id}")
async def get_goal(
    student_id: uuid.UUID,
    goal_id: uuid.UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        stmt = select(Goal).where(Goal.id == goal_id, Goal.student_id == student_id)
        res = await db.execute(stmt)
        g = res.scalar_one_or_none()
        if not g:
            raise HTTPException(status_code=404, detail="Goal not found")
        return ok(data={
            "id": str(g.id),
            "student_id": str(g.student_id),
            "title": g.title,
            "description": g.description,
            "subject_id": str(g.subject_id) if g.subject_id else None,
            "priority": g.priority.value if hasattr(g.priority, "value") else str(g.priority),
            "status": g.status.value if hasattr(g.status, "value") else str(g.status),
            "target_date": g.target_date.isoformat() if g.target_date else None,
            "weekly_hours_target": g.weekly_hours_target,
            "created_at": g.created_at.isoformat() if g.created_at else None,
        })

    data = await d1_adapter.call("/internal/goals/get", {
        "student_id": str(student_id), "goal_id": str(goal_id), "actor_id": str(user.id),
    })
    return ok(data=data)


@router.put("/{goal_id}")
async def update_goal(
    student_id: uuid.UUID,
    goal_id: uuid.UUID,
    payload: GoalCreate,
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        stmt = select(Goal).where(Goal.id == goal_id, Goal.student_id == student_id)
        res = await db.execute(stmt)
        g = res.scalar_one_or_none()
        if not g:
            raise HTTPException(status_code=404, detail="Goal not found")
        g.title = payload.title
        g.description = payload.description
        g.subject_id = payload.subject_id
        g.priority = GoalPriority(payload.priority)
        g.target_date = payload.target_date
        g.weekly_hours_target = payload.weekly_hours_target
        await db.commit()
        return ok(data={"id": str(g.id)}, message="Goal updated")

    data = await d1_adapter.call("/internal/goals/update", {
        "student_id": str(student_id), "goal_id": str(goal_id), "actor_id": str(parent.id),
        **payload.model_dump(mode="json"),
    })
    return ok(data=data, message="Goal updated")


@router.patch("/{goal_id}/status")
async def update_goal_status(
    student_id: uuid.UUID,
    goal_id: uuid.UUID,
    payload: GoalStatusUpdate,
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        stmt = select(Goal).where(Goal.id == goal_id, Goal.student_id == student_id)
        res = await db.execute(stmt)
        g = res.scalar_one_or_none()
        if not g:
            raise HTTPException(status_code=404, detail="Goal not found")
        g.status = GoalStatus(payload.status)
        await db.commit()
        return ok(data={"id": str(g.id), "status": g.status.value}, message="Goal status updated")

    data = await d1_adapter.call("/internal/goals/status", {
        "student_id": str(student_id), "goal_id": str(goal_id), "actor_id": str(parent.id),
        **payload.model_dump(),
    })
    return ok(data=data, message="Goal status updated")


@router.delete("/{goal_id}")
async def delete_goal(
    student_id: uuid.UUID,
    goal_id: uuid.UUID,
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        stmt = select(Goal).where(Goal.id == goal_id, Goal.student_id == student_id)
        res = await db.execute(stmt)
        g = res.scalar_one_or_none()
        if g:
            await db.delete(g)
            await db.commit()
        return ok(message="Goal deleted")

    await d1_adapter.call("/internal/goals/delete", {
        "student_id": str(student_id), "goal_id": str(goal_id), "actor_id": str(parent.id),
    })
    return ok(message="Goal deleted")
