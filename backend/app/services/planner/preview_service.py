"""D1 snapshot orchestration for a read-only weekly slot preview."""

from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException

from app.core.d1_adapter import d1_adapter
from app.services.planner.curriculum_scope import require_supported_curriculum
from app.services.planner.intervals import Interval


def _parse_fixed(rows: list[dict]) -> list[Interval]:
    result = []
    for row in rows:
        start = datetime.fromisoformat(row["scheduled_start"].replace("Z", "+00:00"))
        end = datetime.fromisoformat(row["scheduled_end"].replace("Z", "+00:00"))
        if start.tzinfo is None or end.tzinfo is None:
            raise ValueError("Scheduled tasks must have a timezone offset")
        result.append(Interval(start.astimezone(timezone.utc), end.astimezone(timezone.utc)))
    return result


def _window(item: Interval, tz) -> dict:
    return {
        "start": item.start.astimezone(tz).isoformat(timespec="minutes"),
        "end": item.end.astimezone(tz).isoformat(timespec="minutes"),
        "minutes": item.minutes,
    }


async def weekly_preview(student_id: str, actor_id: str, week_start: date) -> dict:
    if week_start.weekday() != 0 or week_start > date.max - timedelta(days=8):
        raise HTTPException(status_code=422, detail="week_start must be a Monday")
    data = await d1_adapter.call("/internal/planner/inputs", {
        "student_id": student_id,
        "actor_id": actor_id,
        "week_start": week_start.isoformat(),
        "week_end": (week_start + timedelta(days=7)).isoformat(),
    })
    if not data["availability"]:
        raise HTTPException(status_code=422, detail={
            "code": "PLANNER_INPUT_INCOMPLETE", "missing_fields": ["availability"],
        })
    if not data["subjects"]:
        raise HTTPException(status_code=422, detail={
            "code": "PLANNER_INPUT_INCOMPLETE", "missing_fields": ["subjects"],
        })
    require_supported_curriculum(data["subjects"], data["topics"])
    from app.services.planner.generation import prepare_week

    prepared = await prepare_week(data, student_id, actor_id, week_start, strict=False)
    days, tz, targets = prepared["days"], prepared["tz"], prepared["weekly_targets"]
    tasks = prepared["generated"]
    serialized = [{
        "date": day.date.isoformat(),
        "free_windows": [_window(window, tz) for window in day.free_windows],
        "slots": [{"start": task["start"], "end": task["end"], "minutes": task["planned_minutes"]}
                  for task in tasks if task["start"][:10] == day.date.isoformat()],
        "planned_minutes": sum(task["planned_minutes"] for task in tasks if task["start"][:10] == day.date.isoformat()),
    } for day in days]
    total_slots = len(tasks)
    available_minutes = sum(task["planned_minutes"] for task in tasks)
    theoretical_minutes = sum(window.minutes for day in days for window in day.free_windows)
    fixed_minutes = prepared["fixed_minutes"]
    return {
        "student_id": student_id,
        "timezone": tz.key,
        "week_start": week_start.isoformat(),
        "week_end": (week_start + timedelta(days=7)).isoformat(),
        "status": "ready" if total_slots else "no_valid_slots",
        "reason_code": None if total_slots else "NO_VALID_SLOTS",
        "days": serialized,
        "total_slots": total_slots,
        "total_minutes": available_minutes,
        "theoretical_minutes": theoretical_minutes,
        "feasible_minutes": available_minutes,
        "input_revision": data["input_revision"],
        "goal_source": targets.source,
        "weekly_target_minutes": targets.target_minutes,
        "weekly_capacity_minutes": fixed_minutes + available_minutes,
        "weekly_shortfall_minutes": max(0, targets.target_minutes - fixed_minutes - available_minutes),
        "subject_goals": [{"subject_id": subject_id,
                           "subject_name": next((subject["name"] for subject in data["subjects"]
                                                 if subject["subject_id"] == subject_id), "Môn học"),
                           "target_minutes": minutes}
                          for subject_id, minutes in sorted(targets.subject_targets.items())],
    }
