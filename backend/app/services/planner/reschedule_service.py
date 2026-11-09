"""Parent-controlled moves within a plan, using the same constraints as generation."""

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from fastapi import HTTPException

from app.core.d1_adapter import d1_adapter
from app.schemas.planner_inputs import StudentSettings, WeeklySlot
from app.schemas.tasks import TaskRescheduleRequest
from app.services.planner.generation import _validate_generated
from app.services.planner.intervals import Interval
from app.services.planner.preview_service import _parse_fixed
from app.services.planner.slots import DayPreview, preview_week


async def reschedule_task(task_id: str, actor_id: str, payload: TaskRescheduleRequest) -> dict:
    context = await d1_adapter.call("/internal/tasks/context", {"task_id": task_id, "actor_id": actor_id})
    if context["status"] not in {"pending", "missed"}:
        raise HTTPException(status_code=409, detail="task_state_conflict")
    tz = ZoneInfo(context["timezone"])
    start = payload.scheduled_start.astimezone(tz)
    end = start + timedelta(minutes=context["estimated_minutes"])
    if not (context["week_start"] <= start.date().isoformat() <= end.date().isoformat() <= context["week_end"]):
        raise HTTPException(status_code=422, detail="Move the session within its original week; create a new plan for another week")
    week = date.fromisoformat(context["week_start"])
    snapshot = await d1_adapter.call("/internal/planner/inputs", {
        "student_id": context["student_id"], "actor_id": actor_id,
        "week_start": week.isoformat(), "week_end": (week + timedelta(days=7)).isoformat(),
        "reschedule_task_id": task_id,
    })
    settings = StudentSettings.model_validate(snapshot["settings"] or {})
    if context.get("completion_policy") in {"assessment_required", "activity_evidence"}:
        settings = settings.model_copy(update={"break_minutes": max(10, settings.break_minutes)})
        day_rows = [row for row in snapshot["fixed_tasks"]
                    if datetime.fromisoformat(row["scheduled_start"].replace("Z", "+00:00")).astimezone(tz).date() == start.date()]
        if len(day_rows) >= settings.max_daily_sessions:
            raise HTTPException(status_code=422, detail="Đã đạt giới hạn số phiên trong ngày")
        if context.get("task_type") != "review" and sum(
            row.get("subject_id") == context.get("subject_id") and row.get("task_type") != "review"
            for row in day_rows
        ) >= settings.max_new_units_per_subject_per_day:
            raise HTTPException(status_code=422, detail="Đã đạt giới hạn bài mới của môn trong ngày")
    fixed = _parse_fixed(snapshot["fixed_tasks"])
    if context["estimated_minutes"] > settings.session_minutes:
        raise HTTPException(status_code=422, detail="Session exceeds the current session limit; regenerate the plan")
    days = preview_week(week, tz.key, settings,
                        *[[WeeklySlot.model_validate(row) for row in snapshot[kind]]
                          for kind in ("availability", "school", "extra", "blocked")], fixed_tasks=fixed)
    proposed = {"start": start.isoformat(timespec="minutes"), "end": end.isoformat(timespec="minutes"),
                "planned_minutes": context["estimated_minutes"]}
    interval = Interval(start, end)
    pause = timedelta(minutes=settings.break_minutes or 1)
    if any(interval.start < item.end + pause and interval.end > item.start - pause for item in fixed):
        raise HTTPException(status_code=422, detail="Session conflicts with another session or its rest period")
    try:
        _validate_generated([proposed], [DayPreview(day.date, day.free_windows, day.free_windows) for day in days], settings, fixed, tz)
    except HTTPException as exc:
        raise HTTPException(status_code=422, detail="Choose future available time respecting school, rest and study limits") from exc
    return await d1_adapter.call("/internal/tasks/reschedule", {
        "task_id": task_id, "actor_id": actor_id, "event_id": str(payload.event_id),
        "scheduled_start": proposed["start"], "scheduled_end": proposed["end"],
        "input_revision": snapshot["input_revision"],
    })
