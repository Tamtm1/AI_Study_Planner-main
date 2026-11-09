"""Preview valid weekly slots and generate deterministic study plans with SQLite dev fallback."""

import uuid
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_parent, get_current_user
from app.core.config import settings
from app.core.d1_adapter import d1_adapter
from app.core.database import get_db
from app.models.user import User
from app.schemas.plan_generation import (
    GeneratedPlanRead,
    PlanGenerateRequest,
    PlanRegenerateRequest,
    PlanSummaryRead,
)
from app.schemas.planner_preview import WeeklyPreviewRead
from app.services.planner.generation import generate_week
from app.services.planner.preview_service import weekly_preview
from app.services.planner.sqlite_planner import (
    sqlite_current_plan,
    sqlite_generate_plan,
    sqlite_weekly_preview,
)
from app.utils.response import APIResponse, ok

router = APIRouter(prefix="/students/{student_id}/plans", tags=["Planner preview"])


@router.get("/preview", response_model=APIResponse[WeeklyPreviewRead])
async def preview_slots(
    student_id: uuid.UUID,
    week_start: Annotated[date, Query()],
    user: Annotated[User, Depends(get_current_user)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        return ok(data=await sqlite_weekly_preview(str(student_id), week_start, db))
    return ok(data=await weekly_preview(str(student_id), str(user.id), week_start))


@router.get("/current", response_model=APIResponse[GeneratedPlanRead | None])
async def current_plan(
    student_id: uuid.UUID,
    week_start: Annotated[date, Query()],
    user: Annotated[User, Depends(get_current_user)],
    db: AsyncSession = Depends(get_db),
):
    if week_start.weekday() != 0:
        raise HTTPException(status_code=422, detail="week_start must be a Monday")
    if settings.DATA_BACKEND != "d1":
        data = await sqlite_current_plan(str(student_id), week_start, db)
        return ok(data=data)
    result = await d1_adapter.call("/internal/plans/current", {
        "student_id": str(student_id), "actor_id": str(user.id), "week_start": week_start.isoformat(),
    })
    if result["plan"] is None:
        return ok(data=None)
    return ok(data=GeneratedPlanRead.model_validate(result["plan"]))


@router.get("", response_model=APIResponse[list[PlanSummaryRead]])
async def list_plans(
    student_id: uuid.UUID,
    user: Annotated[User, Depends(get_current_user)],
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0, le=10000)] = 0,
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        from datetime import datetime as dt

        from sqlalchemy import text
        res = await db.execute(text("""
            SELECT p.id, p.student_id, p.start_date, p.end_date, p.status, p.planner_version,
                   COUNT(t.id) as task_count,
                   COALESCE(SUM(t.estimated_minutes), 0) as total_minutes,
                   p.created_at
            FROM study_plans p
            LEFT JOIN study_tasks t ON t.study_plan_id = p.id
            WHERE p.student_id = :student_id
            GROUP BY p.id
            ORDER BY p.start_date DESC
            LIMIT :limit OFFSET :offset
        """), {"student_id": str(student_id), "limit": limit, "offset": offset})
        rows = res.fetchall()
        plans = []
        for r in rows:
            plans.append(PlanSummaryRead(
                id=uuid.UUID(str(r[0])),
                student_id=uuid.UUID(str(r[1])),
                week_start=date.fromisoformat(str(r[2])) if isinstance(r[2], str) else r[2],
                week_end=date.fromisoformat(str(r[3])) if isinstance(r[3], str) else r[3],
                status=r[4] or "active",
                planner_version=r[5] or "v1.0-sqlite",
                task_count=r[6] or 0,
                total_minutes=r[7] or 0,
                created_at=dt.fromisoformat(str(r[8])) if isinstance(r[8], str) else (r[8] or dt.now()),
            ))
        return ok(data=plans)
    result = await d1_adapter.call("/internal/plans/list", {
        "student_id": str(student_id), "actor_id": str(user.id),
        "limit": limit, "offset": offset,
    })
    return ok(data=[PlanSummaryRead.model_validate(row) for row in result["plans"]])


@router.post("/generate", response_model=APIResponse[GeneratedPlanRead], status_code=201)
async def generate_plan(
    student_id: uuid.UUID,
    payload: PlanGenerateRequest,
    parent: Annotated[User, Depends(get_current_parent)],
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Generate and persist a deterministic weekly plan with Gemini AI enrichment."""
    if settings.DATA_BACKEND != "d1":
        plan = await sqlite_generate_plan(str(student_id), str(parent.id), payload.week_start, db)
        return ok(data=plan, message="Weekly plan generated with AI")
    return ok(data=await generate_week(str(student_id), str(parent.id), payload.week_start,
                                       request_id=request.state.request_id),
              message="Weekly plan generated")


@router.post("/regenerate", response_model=APIResponse[GeneratedPlanRead])
async def regenerate_plan(
    student_id: uuid.UUID,
    payload: PlanRegenerateRequest,
    parent: Annotated[User, Depends(get_current_parent)],
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Replace pending sessions while preserving work already started or completed."""
    if settings.DATA_BACKEND != "d1":
        plan = await sqlite_generate_plan(str(student_id), str(parent.id), payload.week_start, db)
        return ok(data=plan, message="Weekly plan regenerated with AI")
    return ok(data=await generate_week(str(student_id), str(parent.id), payload.week_start,
                                       str(payload.generation_key), request.state.request_id),
              message="Weekly plan regenerated")
