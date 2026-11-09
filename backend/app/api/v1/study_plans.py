"""Read a persisted weekly plan by ID with student ownership enforced in D1 with SQLite dev fallback."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_parent, get_current_user
from app.core.config import settings
from app.core.d1_adapter import d1_adapter
from app.core.database import get_db
from app.models.user import User
from app.schemas.plan_generation import GeneratedPlanRead
from app.services.planner.sqlite_planner import sqlite_current_plan
from app.utils.response import APIResponse, ok

router = APIRouter(prefix="/study-plans", tags=["Study Plans"])


@router.get("/{plan_id}", response_model=APIResponse[GeneratedPlanRead])
async def get_study_plan(
    plan_id: uuid.UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import text
        res = await db.execute(text("SELECT student_id, start_date FROM study_plans WHERE id = :id"), {"id": str(plan_id)})
        row = res.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Study plan not found")
        plan = await sqlite_current_plan(str(row[0]), row[1], db)
        if not plan:
            raise HTTPException(status_code=404, detail="Study plan not found")
        return ok(data=plan)
    result = await d1_adapter.call("/internal/plans/get", {
        "plan_id": str(plan_id), "actor_id": str(user.id),
    })
    return ok(data=GeneratedPlanRead.model_validate(result["plan"]))


@router.post("/{plan_id}/archive")
async def archive_study_plan(
    plan_id: uuid.UUID,
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import text
        await db.execute(text("UPDATE study_plans SET status = 'archived', updated_at = datetime('now') WHERE id = :id"), {"id": str(plan_id)})
        await db.commit()
        return ok(message="Plan archived; completed work and progress are retained")
    return ok(data=await d1_adapter.call("/internal/plans/archive", {
        "plan_id": str(plan_id), "actor_id": str(parent.id),
    }), message="Plan archived; completed work and progress are retained")
