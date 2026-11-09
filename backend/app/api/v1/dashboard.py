"""D1-backed dashboard endpoints with SQLite dev fallback."""

import uuid
from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_parent, get_current_user
from app.api.v1.students import _sqlite_get_student, _sqlite_list_students
from app.core.config import settings
from app.core.database import get_db
from app.models.user import User
from app.schemas.dashboard import ParentDashboardRead, ReportWeek, StudentDashboardRead
from app.services.dashboard_service import DashboardService
from app.utils.response import APIResponse, ok

router = APIRouter(tags=["Dashboard"])


@router.get("/students/{student_id}/dashboard", response_model=APIResponse[StudentDashboardRead])
async def student_dashboard(
    student_id: uuid.UUID,
    user: Annotated[User, Depends(get_current_user)],
    week_start: Annotated[ReportWeek | None, Query()] = None,
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        s = await _sqlite_get_student(db, student_id)
        today = date.today()
        ws = week_start or (today - timedelta(days=today.weekday()))
        we = ws + timedelta(days=6)

        # 1 query for task aggregate stats
        res = await db.execute(text("""
            SELECT COUNT(t.id),
                   SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END),
                   SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END),
                   SUM(CASE WHEN t.status = 'pending' THEN 1 ELSE 0 END),
                   COALESCE(SUM(t.estimated_minutes), 0)
            FROM study_tasks t
            JOIN study_plans p ON p.id = t.study_plan_id
            WHERE p.student_id = :student_id
        """), {"student_id": str(student_id)})
        stat_row = res.fetchone() or (0, 0, 0, 0, 0)
        tot = stat_row[0] or 0
        comp = stat_row[1] or 0
        inp = stat_row[2] or 0
        pend = stat_row[3] or 0
        planned = stat_row[4] or 0
        rate = int((comp / tot) * 100) if tot > 0 else 0

        # 1 query for upcoming tasks
        t_res = await db.execute(text("""
            SELECT t.id, t.title, t.task_type, t.status, t.scheduled_start, t.scheduled_end,
                   t.estimated_minutes, t.priority, s.name as subject_name
            FROM study_tasks t
            JOIN study_plans p ON p.id = t.study_plan_id
            LEFT JOIN subjects s ON s.id = t.subject_id
            WHERE p.student_id = :student_id
            ORDER BY t.scheduled_start ASC
            LIMIT 5
        """), {"student_id": str(student_id)})
        upcoming = [
            {
                "id": str(r[0]),
                "title": r[1],
                "task_type": r[2] or "study",
                "status": r[3] or "pending",
                "scheduled_start": r[4],
                "scheduled_end": r[5],
                "estimated_minutes": r[6] or 45,
                "priority": r[7] or 3,
                "subject_name": r[8] or "Môn học",
            }
            for r in t_res.fetchall()
        ]

        return ok(data={
            "student": s,
            "timezone": s.get("timezone", "Asia/Ho_Chi_Minh"),
            "today": today,
            "week_start": ws,
            "week_end": we,
            "week": {
                "total_tasks": tot,
                "completed_tasks": comp,
                "in_progress_tasks": inp,
                "pending_tasks": pend,
                "missed_tasks": 0,
                "skipped_tasks": 0,
                "planned_minutes": planned,
                "actual_minutes": 0,
                "completion_rate": rate,
            },
            "daily": [],
            "today_tasks": [],
            "upcoming_tasks": upcoming,
            "subjects": [],
            "review_due_topics": [],
            "recent_activity": [],
        })
    return ok(data=await DashboardService.student(str(student_id), str(user.id), week_start))


@router.get("/parents/dashboard", response_model=APIResponse[ParentDashboardRead])
async def parent_dashboard(
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        students_list = await _sqlite_list_students(db, parent.id)
        if not students_list:
            return ok(data={"students": []})
        today = date.today()
        ws = today - timedelta(days=today.weekday())
        we = ws + timedelta(days=6)

        # Batch query task statistics for all children in 1 single query (No N+1!)
        student_ids = [s["id"] for s in students_list]
        stat_map = {}
        if student_ids:
            placeholders = ", ".join(f":id_{i}" for i in range(len(student_ids)))
            params = {f"id_{i}": sid for i, sid in enumerate(student_ids)}
            sql = f"""
                SELECT p.student_id,
                       COUNT(t.id) as tot,
                       SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as comp,
                       SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) as inp,
                       SUM(CASE WHEN t.status = 'pending' THEN 1 ELSE 0 END) as pend,
                       COALESCE(SUM(t.estimated_minutes), 0) as planned
                FROM study_tasks t
                JOIN study_plans p ON p.id = t.study_plan_id
                WHERE p.student_id IN ({placeholders})
                GROUP BY p.student_id
            """
            res = await db.execute(text(sql), params)
            for r in res.fetchall():
                sid, tot, comp, inp, pend, planned = r[0], r[1] or 0, r[2] or 0, r[3] or 0, r[4] or 0, r[5] or 0
                stat_map[sid] = {
                    "total_tasks": tot,
                    "completed_tasks": comp,
                    "in_progress_tasks": inp,
                    "pending_tasks": pend,
                    "planned_minutes": planned,
                    "completion_rate": int((comp / tot) * 100) if tot > 0 else 0,
                }

        students_dashboard = []
        for s in students_list:
            stats = stat_map.get(s["id"], {
                "total_tasks": 0, "completed_tasks": 0, "in_progress_tasks": 0,
                "pending_tasks": 0, "planned_minutes": 0, "completion_rate": 0,
            })
            students_dashboard.append({
                "student": s,
                "timezone": s.get("timezone", "Asia/Ho_Chi_Minh"),
                "today": today,
                "week_start": ws,
                "week_end": we,
                "week": {
                    "total_tasks": stats["total_tasks"],
                    "completed_tasks": stats["completed_tasks"],
                    "in_progress_tasks": stats["in_progress_tasks"],
                    "pending_tasks": stats["pending_tasks"],
                    "missed_tasks": 0,
                    "skipped_tasks": 0,
                    "planned_minutes": stats["planned_minutes"],
                    "actual_minutes": 0,
                    "completion_rate": stats["completion_rate"],
                },
                "daily": [],
                "today_tasks": [],
                "upcoming_tasks": [],
                "subjects": [],
                "review_due_topics": [],
                "recent_activity": [],
            })
        return ok(data={"students": students_dashboard})
    return ok(data=await DashboardService.parent(str(parent.id)))
