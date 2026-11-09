"""Deterministic topic selection and greedy allocation over validated slots."""

import logging
import uuid
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from pydantic import ValidationError

from app.ai.gemini_client import gemini_client
from app.core.config import settings as app_settings
from app.core.d1_adapter import d1_adapter
from app.schemas.plan_generation import GeneratedPlanRead
from app.schemas.planner_inputs import StudentSettings, WeeklySlot
from app.services.planner.curriculum_scope import require_supported_curriculum
from app.services.planner.enrichment import enrich_tasks
from app.services.planner.intervals import Interval, subtract
from app.services.planner.preview_service import _parse_fixed
from app.services.planner.slots import preview_week
from app.services.planner.weekly_goals import (
    fixed_study_minutes,
    goal_summary,
    weekly_goals,
)

logger = logging.getLogger(__name__)
PLANNER_VERSION = "greedy-topics-v7"


@dataclass(frozen=True)
class PriorityWeights:
    progress_gap: float = 0.25
    weak_subject: int = 25
    goal_subject: int = 20
    review_due: int = 20
    urgent_goal: int = 15
    urgent_within_days: int = 7
    extra_class_per_minute: float = 0.05
    extra_class_cap: int = 20
    low_mastery_threshold: int = 50
    low_mastery_per_point: float = 0.1
    alternate_subject_gap: int = 8
    scheduled_minute_penalty: float = 0.2


PRIORITY = PriorityWeights()


def _target_mastery(subject: dict) -> int:
    """A level is 20 self-reported mastery points; unset targets retain the 80 default."""
    return (subject.get("target_level") or 4) * 20


def _topic_pending(topic: dict, subject: dict, week_end: date) -> bool:
    return (topic["mastery"] is None or float(topic["mastery"]) < _target_mastery(subject) or
            bool(topic["next_review_at"] and topic["next_review_at"] <= week_end.isoformat()))


def _priority(subject: dict, goals: list[dict], subject_mastery: float | None,
              extra_class_minutes: int, local_day: date) -> tuple[float, str]:
    relevant = [goal for goal in goals if goal["subject_id"] in (None, subject["subject_id"])]
    # A general goal applies to every selected subject; a subject goal applies only to its match.
    subject_goal = bool(subject["is_goal_subject"]) or bool(relevant)
    due_days = [
        (date.fromisoformat(goal["target_date"]) - local_day).days
        for goal in relevant if goal["target_date"]
    ]
    urgent = bool(due_days and min(due_days) <= PRIORITY.urgent_within_days)
    if subject["priority_override"] is not None:
        score = float(subject["priority_override"])
    else:
        # Missing history is not zero mastery; parent-entered strength is a separate fallback.
        assessed_mastery = subject_mastery
        if assessed_mastery is None and subject["strength_level"] is not None:
            assessed_mastery = float(subject["strength_level"] * 20)
        progress_component = PRIORITY.progress_gap * max(0, _target_mastery(subject) - assessed_mastery) if assessed_mastery is not None else 0
        score = progress_component + (PRIORITY.weak_subject if subject["is_weak_subject"] else 0)
        score += PRIORITY.goal_subject if subject_goal else 0
        score += PRIORITY.urgent_goal if urgent else 0
        score -= min(PRIORITY.extra_class_cap, PRIORITY.extra_class_per_minute * extra_class_minutes)
    score = min(100.0, max(0.0, score))
    if subject["is_weak_subject"]:
        reason = "WEAK_SUBJECT"
    elif subject_goal:
        reason = "GOAL_SUBJECT"
    elif subject["strength_level"] is not None and subject["strength_level"] <= 2:
        reason = "LOW_STRENGTH"
    else:
        reason = "CURRICULUM_ORDER"
    return score, reason


def _extra_class_minutes(rows: list[dict], subject_id: str) -> int:
    total = 0
    for row in rows:
        if row.get("subject_id") != subject_id:
            continue
        start_hour, start_minute = map(int, row["start_time"].split(":"))
        end_hour, end_minute = map(int, row["end_time"].split(":"))
        total += end_hour * 60 + end_minute - (start_hour * 60 + start_minute)
    return total


def _validate_generated(tasks: list[dict], days: list, settings: StudentSettings,
                        fixed_tasks: list[Interval] | None = None,
                        tz: ZoneInfo | None = None) -> None:
    """Check persisted tasks against the exact slots returned by the constraint engine."""
    tz = tz or ZoneInfo("UTC")
    allowed = [slot for day in days for slot in (day.allocation_windows if day.allocation_windows is not None else day.study_slots)]
    scheduled: list[Interval] = []
    daily_totals: dict[date, int] = {}
    def count_daily(interval: Interval) -> None:
        cursor = interval.start
        while cursor < interval.end:
            local_day = cursor.astimezone(tz).date()
            next_midnight = datetime.combine(local_day + timedelta(days=1), datetime.min.time(),
                                             tzinfo=tz).astimezone(timezone.utc)
            segment_end = min(interval.end, next_midnight)
            daily_totals[local_day] = daily_totals.get(local_day, 0) + int(
                (segment_end - cursor).total_seconds() // 60)
            cursor = segment_end

    for fixed in fixed_tasks or []:
        count_daily(fixed)
    for task in tasks:
        start = datetime.fromisoformat(task["start"])
        end = datetime.fromisoformat(task["end"])
        if start.tzinfo is None or end.tzinfo is None or end <= start:
            raise HTTPException(status_code=503, detail="Generated task has an invalid time range")
        interval = Interval(start.astimezone(timezone.utc), end.astimezone(timezone.utc))
        if interval.minutes != task["planned_minutes"] or not any(
            slot.start <= interval.start and interval.end <= slot.end for slot in allowed
        ):
            raise HTTPException(status_code=503, detail="Generated task does not fit a valid study slot")
        if not settings.minimum_session_minutes <= interval.minutes <= settings.session_minutes:
            raise HTTPException(status_code=503, detail="Generated task violates session limits")
        scheduled.append(interval)
        count_daily(interval)

    scheduled.extend(fixed_tasks or [])
    scheduled.sort(key=lambda interval: interval.start)
    if any(current.start < previous.end for previous, current in zip(scheduled, scheduled[1:])):
        raise HTTPException(status_code=503, detail="Generated tasks overlap")
    if any(minutes > settings.max_daily_minutes for minutes in daily_totals.values()):
        raise HTTPException(status_code=503, detail="Generated tasks exceed the daily limit")
    continuous = 0
    last_end: datetime | None = None
    for interval in scheduled:
        gap = interval.start - last_end if last_end is not None else None
        if gap is None or (gap >= timedelta(minutes=settings.break_minutes)
                           if settings.break_minutes else gap > timedelta(0)):
            continuous = 0
        continuous += interval.minutes
        if continuous > settings.max_continuous_minutes:
            raise HTTPException(status_code=503, detail="Generated tasks exceed the continuous limit")
        last_end = interval.end


def _allocate_tasks(days: list, ranked_candidates: list[dict], settings: StudentSettings,
                    tz: ZoneInfo, used_topics_by_day: dict[date, set[str]] | None = None,
                    weekly_minutes_limit: int | None = None,
                    subject_targets: dict[str, int] | None = None,
                    fixed_by_subject: dict[str, int] | None = None,
                    learning_constraints: bool = False,
                    fixed_rows: list[dict] | None = None) -> list[dict]:
    """Spread a bounded weekly budget across days, then choose ranked topics."""
    generated = []
    previous_subject: str | None = None
    topics_by_day = {day.date: set((used_topics_by_day or {}).get(day.date, set())) for day in days}
    scheduled_by_subject = dict(fixed_by_subject or {})
    weekly_remaining = weekly_minutes_limit
    daily_count: dict[date, int] = {}
    new_by_subject: dict[tuple[date, str], int] = {}
    retained_sessions: list[dict] = []
    review_allocations = sum(row.get("task_type") == "review" for row in fixed_rows or [])
    new_allocations = sum(row.get("task_type") != "review" for row in fixed_rows or [])
    for row in sorted(fixed_rows or [], key=lambda item: item["scheduled_start"]):
        day = datetime.fromisoformat(row["scheduled_start"].replace("Z", "+00:00")).astimezone(tz).date()
        daily_count[day] = daily_count.get(day, 0) + 1
        key = (day, row.get("subject_id"))
        if row.get("task_type") != "review":
            new_by_subject[key] = new_by_subject.get(key, 0) + 1
        retained_sessions.append({"subject_id": row.get("subject_id"),
                                  "start": datetime.fromisoformat(row["scheduled_start"].replace("Z", "+00:00")).astimezone(tz),
                                  "end": datetime.fromisoformat(row.get("scheduled_end", row["scheduled_start"]).replace("Z", "+00:00")).astimezone(tz)})

    rest_minutes = max(10, settings.break_minutes) if learning_constraints else settings.break_minutes
    pauses = [Interval(row["start"].astimezone(timezone.utc) - timedelta(minutes=rest_minutes),
                       row["end"].astimezone(timezone.utc) + timedelta(minutes=rest_minutes))
              for row in retained_sessions if row["end"] > row["start"]]
    remaining_windows = {day.date: subtract(
        day.allocation_windows if day.allocation_windows is not None else day.free_windows or day.study_slots,
        pauses) for day in days}
    daily_used = {day.date: day.existing_minutes for day in days}

    def neighbors_allow(item: dict, slot: Interval, local_day: date) -> bool:
        sessions = [row for row in retained_sessions if row["start"].date() == local_day]
        end = slot.start + timedelta(minutes=item["remaining"])
        before = max((row for row in sessions if row["start"] < slot.start),
                     key=lambda row: row["start"], default=None)
        after = min((row for row in sessions if row["start"] >= slot.start),
                    key=lambda row: row["start"], default=None)
        subject_id = item["subject"]["subject_id"]
        rest = timedelta(minutes=max(10, settings.break_minutes))
        return ((before is None or before["subject_id"] != subject_id and slot.start - before["end"] >= rest)
                and (after is None or after["subject_id"] != subject_id and after["start"] - end >= rest))

    def topic_score(item: dict, day: date) -> float:
        due = item.get("review_date")
        return min(100, item["score"] + (PRIORITY.review_due if due and due <= day else 0))

    def allocation_score(item: dict, day: date) -> float:
        # A subject already receiving time gradually yields to other subjects.
        # Count retained/completed work too; subject goals are filtered first.
        minutes = scheduled_by_subject.get(item["subject"]["subject_id"], 0)
        return topic_score(item, day) - minutes * PRIORITY.scheduled_minute_penalty

    # One session per available day in each round avoids filling Monday first.
    for round_index in range(settings.max_daily_sessions if learning_constraints else max((len(day.study_slots) for day in days), default=0)):
        for day in days:
            if not learning_constraints and round_index >= len(day.study_slots):
                continue
            if weekly_remaining is not None and weekly_remaining < settings.minimum_session_minutes:
                return sorted(generated, key=lambda task: task["start"])
            if learning_constraints and daily_count.get(day.date, 0) >= settings.max_daily_sessions:
                continue
            topics_used_today = topics_by_day[day.date]
            if learning_constraints:
                duration_cap = min(settings.session_minutes, settings.max_continuous_minutes,
                                   settings.max_daily_minutes - daily_used[day.date])
                slots = [Interval(window.start, min(window.end, window.start + timedelta(minutes=duration_cap)))
                         for window in remaining_windows[day.date] if duration_cap >= settings.minimum_session_minutes
                         and window.minutes >= settings.minimum_session_minutes]
            else:
                slots = [day.study_slots[round_index]]
            eligible = []
            for slot in slots:
                eligible = [item for item in ranked_candidates
                            if item["remaining"] >= settings.minimum_session_minutes and
                            (not item.get("not_before") or item["not_before"] <= day.date)]
                if learning_constraints:
                    eligible = [item for item in eligible
                                if item["remaining"] <= slot.minutes
                                and (weekly_remaining is None or item["remaining"] <= weekly_remaining)
                                and neighbors_allow(item, slot, day.date)
                                and (item.get("review_date") and item["review_date"] <= day.date
                                     or new_by_subject.get((day.date, item["subject"]["subject_id"]), 0)
                                     < settings.max_new_units_per_subject_per_day)]
                if eligible:
                    break
            if not eligible:
                continue
            unmet_subjects = {subject_id for subject_id, target in (subject_targets or {}).items()
                              if scheduled_by_subject.get(subject_id, 0) < target}
            target_eligible = [item for item in eligible
                               if item["subject"]["subject_id"] in unmet_subjects]
            if target_eligible:
                eligible = target_eligible
            if learning_constraints and review_allocations > new_allocations:
                # A due review should not permanently crowd out the next prerequisite unit.
                fresh = [item for item in eligible if not item.get("review_date") or item["review_date"] > day.date]
                if fresh:
                    eligible = fresh
            # Spread a day's sessions across available topics before revisiting one.
            # Stable ties preserve review/curriculum ordering from the initial ranking.
            unused = [item for item in eligible if item["topic"]["id"] not in topics_used_today]
            choices = sorted(unused or eligible, key=lambda item: -allocation_score(item, day.date))
            chosen = choices[0]
            alternative = next((item for item in choices[1:]
                                if item["subject"]["subject_id"] != previous_subject and
                                allocation_score(chosen, day.date) - allocation_score(item, day.date)
                                <= PRIORITY.alternate_subject_gap), None)
            if chosen["subject"]["subject_id"] == previous_subject and alternative:
                chosen = alternative
            duration = min(slot.minutes, chosen["remaining"],
                           weekly_remaining if weekly_remaining is not None else slot.minutes)
            if duration < settings.minimum_session_minutes:
                continue
            slot_end = slot.start + timedelta(minutes=duration)
            generated.append({
                "id": str(uuid.uuid4()),
                "subject_id": chosen["subject"]["subject_id"],
                "subject_name": chosen["subject"]["name"],
                "topic_id": chosen["topic"]["id"],
                "topic_title": chosen["topic"]["title"],
                "learning_objective": chosen["topic"]["learning_objective"],
                "start": slot.start.astimezone(tz).isoformat(timespec="minutes"),
                "end": slot_end.astimezone(tz).isoformat(timespec="minutes"),
                "planned_minutes": duration,
                "priority": min(5, max(1, int(round(topic_score(chosen, day.date) / 20)))),
                "reason_code": "REVIEW_DUE" if chosen.get("review_date") and chosen["review_date"] <= day.date else chosen["reason"],
                "learner_context": {
                    "grade": chosen.get("grade"),
                    "current_level": chosen["subject"].get("strength_level"),
                    "target_level": chosen["subject"].get("target_level") or 4,
                    "estimated_mastery": chosen["topic"].get("mastery"),
                    "last_confidence": chosen["topic"].get("last_confidence"),
                    "last_difficulty": chosen["topic"].get("last_difficulty"),
                },
            })
            chosen["remaining"] -= duration
            topics_used_today.add(chosen["topic"]["id"])
            subject_id = chosen["subject"]["subject_id"]
            scheduled_by_subject[subject_id] = scheduled_by_subject.get(subject_id, 0) + duration
            if weekly_remaining is not None:
                weekly_remaining -= duration
            previous_subject = subject_id
            if learning_constraints:
                daily_used[day.date] += duration
                remaining_windows[day.date] = subtract(remaining_windows[day.date], [
                    Interval(slot.start - timedelta(minutes=rest_minutes), slot_end + timedelta(minutes=rest_minutes))])
                daily_count[day.date] = daily_count.get(day.date, 0) + 1
                retained_sessions.append({"subject_id": subject_id, "start": slot.start.astimezone(tz),
                                          "end": slot_end.astimezone(tz)})
                if not chosen.get("review_date") or chosen["review_date"] > day.date:
                    new_allocations += 1
                    key = (day.date, subject_id)
                    new_by_subject[key] = new_by_subject.get(key, 0) + 1
                else:
                    review_allocations += 1
                unit = chosen["topic"]["_unit"]
                generated[-1].update({"learning_unit_id": unit["id"],
                                      "learning_unit_version_id": unit["version_id"],
                                      "content_snapshot_hash": unit["content_hash"],
                                      "completion_policy": unit.get("completion_policy", "assessment_required"),
                                      "learning_unit_title": unit["title"],
                                      "task_type": "review" if chosen.get("review_date")
                                      and chosen["review_date"] <= day.date else "study"})
    return sorted(generated, key=lambda task: task["start"])


async def prepare_week(snapshot: dict, student_id: str, actor_id: str, week_start: date,
                       existing_plan: dict | None = None, *, strict: bool = True,
                       now: datetime | None = None) -> dict:
    """Read-only feasibility computation shared by preview and persistence orchestration.

    It consumes the same snapshot/catalog/policy and never requests AI or writes a plan.
    """
    missing = []
    if not snapshot["availability"]:
        missing.append("availability")
    if not snapshot["subjects"]:
        missing.append("subjects")
    if missing:
        raise HTTPException(status_code=422, detail={
            "code": "PLANNER_INPUT_INCOMPLETE", "missing_fields": missing,
        })
    subject_ids = {subject["subject_id"] for subject in snapshot["subjects"]}
    try:
        weekly_targets = weekly_goals(snapshot["goals"], subject_ids)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail={
            "code": "GOAL_HOURS_CONFLICT", "message": str(exc),
        }) from exc
    verified_by_subject: dict[str, list[dict]] = {subject_id: [] for subject_id in subject_ids}
    for topic in snapshot["topics"]:
        verified_by_subject[topic["subject_id"]].append(topic)
    require_supported_curriculum(snapshot["subjects"], snapshot["topics"])
    week_end = week_start + timedelta(days=6)
    subjects_by_id = {subject["subject_id"]: subject for subject in snapshot["subjects"]}
    learning_enabled = app_settings.LEARNING_ENGINE_ENABLED
    learning_missing_subjects: list[str] = []
    if learning_enabled:
        catalog = await d1_adapter.call("/internal/learning/catalog", {
            "student_id": student_id, "actor_id": actor_id,
            "content_preview": app_settings.LEARNING_CONTENT_PREVIEW
            and app_settings.ENVIRONMENT in {"development", "test"},
        })
        topic_map = {topic["id"]: topic for topic in snapshot["topics"]}
        verified_by_subject = {subject_id: [] for subject_id in subject_ids}
        units = catalog.get("units", [])
        def effective_mastery(unit: dict):
            scores = [row["mastery"] for row in unit.get("objective_scores", []) if row.get("mastery") is not None]
            if unit.get("mastery") is not None:
                scores.append(unit["mastery"])
            return min(scores) if scores else None

        mastered_codes = {unit.get("code") for unit in units
                          if effective_mastery(unit) is not None and effective_mastery(unit) >= 70
                          and unit.get("mastery_status") in {"provisional", "confirmed"}
                          and unit.get("evidence_source", "deterministic-v1") in {"deterministic-v1", "parent-rubric-v1"}
                          and all(any(row.get("key") == objective["key"] and row.get("mastery", 0) >= 70
                                      for row in unit.get("objective_scores", []))
                                  for objective in unit.get("objectives", []))}
        retained_units = {row.get("learning_unit_id") for row in snapshot["fixed_tasks"]}
        for unit in units:
            original = topic_map.get(unit["topic_id"])
            if (original is None or unit["id"] in retained_units
                    or any(code not in mastered_codes for code in unit.get("prerequisites", []))):
                continue
            objectives = unit.get("objectives", [])
            candidate = {**original, "_unit": unit, "title": unit["title"],
                         "estimated_minutes": unit["estimated_minutes"],
                         "mastery": effective_mastery(unit), "next_review_at": unit.get("next_review_at"),
                         "learning_objective": "; ".join(obj.get("text", "") for obj in objectives)
                         or original["learning_objective"]}
            verified_by_subject[original["subject_id"]].append(candidate)
        learning_missing_subjects = [subject_id for subject_id, topics in verified_by_subject.items() if not topics]
        if strict and not any(verified_by_subject.values()):
            raise HTTPException(status_code=422, detail={
                "code": "LEARNING_CONTENT_UNAVAILABLE", "subject_ids": sorted(learning_missing_subjects),
                "message": "Chưa có bài học được xuất bản cho môn/lớp đã chọn. Hãy nhập nội dung hoặc bật bản học thử ở local.",
            })
    candidates_by_subject = {
        subject_id: [topic for topic in topics if _topic_pending(topic, subjects_by_id[subject_id], week_end)]
        for subject_id, topics in verified_by_subject.items()
    }
    if strict and not any(candidates_by_subject.values()):
        raise HTTPException(status_code=422, detail={
            "code": "NO_TOPICS_PENDING", "message": "All verified topics are mastered and no review is due this week.",
        })

    try:
        tz = ZoneInfo(snapshot["student"]["timezone"])
        settings = StudentSettings.model_validate(snapshot["settings"] or {})
        if learning_enabled:
            settings = settings.model_copy(update={"break_minutes": max(10, settings.break_minutes)})
        availability = [WeeklySlot.model_validate(row) for row in snapshot["availability"]]
        school = [WeeklySlot.model_validate(row) for row in snapshot["school"]]
        extra = [WeeklySlot.model_validate(row) for row in snapshot["extra"]]
        blocked = [WeeklySlot.model_validate(row) for row in snapshot["blocked"]]
        fixed = _parse_fixed(snapshot["fixed_tasks"])
        days = preview_week(week_start, tz.key, settings, availability, school,
                            extra, blocked, fixed_tasks=fixed, now=now)
    except (ValidationError, ValueError, KeyError, TypeError) as exc:
        raise HTTPException(status_code=503, detail="Planner inputs are invalid") from exc

    mastery_by_subject: dict[str, list[float]] = {}
    for topic in (list(topic for topics in verified_by_subject.values() for topic in topics)
                  if learning_enabled else snapshot["topics"]):
        if topic["mastery"] is not None:
            mastery_by_subject.setdefault(topic["subject_id"], []).append(float(topic["mastery"]))
    average_mastery = {subject_id: sum(values) / len(values)
                       for subject_id, values in mastery_by_subject.items()}
    ranked_subjects = []
    for subject in snapshot["subjects"]:
        score, subject_reason = _priority(
            subject, snapshot["goals"], average_mastery.get(subject["subject_id"]),
            _extra_class_minutes(snapshot["extra"], subject["subject_id"]), week_start,
        )
        for topic in candidates_by_subject[subject["subject_id"]]:
            review_date = date.fromisoformat(topic["next_review_at"]) if topic["next_review_at"] else None
            mastery = topic["mastery"]
            topic_score = score
            if mastery is not None:
                topic_score += max(0, PRIORITY.low_mastery_threshold - float(mastery)) * PRIORITY.low_mastery_per_point
            if mastery is not None and float(mastery) <= PRIORITY.low_mastery_threshold:
                reason = "LOW_MASTERY"
            else:
                reason = subject_reason
            ranked_subjects.append({"subject": subject, "topic": topic,
                                    "score": min(100.0, max(0.0, topic_score)),
                                    "reason": reason,
                                    "grade": snapshot["student"]["grade"],
                                    "review_date": review_date,
                                    "not_before": review_date if mastery is not None and float(mastery) >= _target_mastery(subject) else None,
                                    "remaining": topic["estimated_minutes"]})
    ranked_subjects.sort(key=lambda item: (-item["score"], not bool(item["topic"]["next_review_at"] and item["topic"]["next_review_at"] <= week_end.isoformat()), item["topic"]["order_index"],
                                           item["subject"]["subject_id"], item["topic"]["id"]))
    retained_topics_by_day: dict[date, set[str]] = {}
    for task in snapshot["fixed_tasks"]:
        local_day = datetime.fromisoformat(task["scheduled_start"].replace("Z", "+00:00")).astimezone(tz).date()
        retained_topics_by_day.setdefault(local_day, set()).add(task.get("curriculum_topic_id", task.get("topic_id")))
    fixed_minutes, fixed_by_subject = fixed_study_minutes(
        snapshot["fixed_tasks"], fixed, week_start, tz)
    remaining_weekly = max(0, weekly_targets.target_minutes - fixed_minutes)
    generated = _allocate_tasks(
        days, ranked_subjects, settings, tz, retained_topics_by_day,
        weekly_minutes_limit=remaining_weekly,
        subject_targets=weekly_targets.subject_targets,
        fixed_by_subject=fixed_by_subject,
        learning_constraints=learning_enabled,
        fixed_rows=snapshot["fixed_tasks"],
    )
    if strict and not generated and not existing_plan:
        raise HTTPException(status_code=422, detail={
            "code": "WEEKLY_TARGET_REACHED" if remaining_weekly < settings.minimum_session_minutes
                    else "NO_VALID_SLOTS",
            "message": "No study session can be assigned to curriculum topics.",
        })

    _validate_generated(generated, days, settings, fixed, tz)
    return {"generated": generated, "days": days, "settings": settings, "fixed": fixed, "tz": tz,
            "weekly_targets": weekly_targets, "fixed_minutes": fixed_minutes, "fixed_by_subject": fixed_by_subject,
            "learning_enabled": learning_enabled, "learning_missing_subjects": learning_missing_subjects,
            "ranked_subjects": ranked_subjects}


async def generate_week(student_id: str, actor_id: str, week_start: date,
                        generation_key: str | None = None,
                        request_id: str | None = None) -> dict:
    if week_start.weekday() != 0 or week_start > date.max - timedelta(days=8):
        raise HTTPException(status_code=422, detail="week_start must be a Monday")
    existing_plan = None
    expected_generation_key = None
    if generation_key is not None:
        current = await d1_adapter.call("/internal/plans/current", {
            "student_id": student_id,
            "actor_id": actor_id,
            "week_start": week_start.isoformat(),
        })
        existing_plan = current.get("plan")
        if existing_plan is None:
            raise HTTPException(status_code=404, detail="No active plan exists for this week")
        if existing_plan.get("generation_key") == generation_key:
            return GeneratedPlanRead.model_validate(existing_plan).model_dump(mode="json")
        expected_generation_key = existing_plan.get("generation_key")
    snapshot = await d1_adapter.call("/internal/planner/inputs", {
        "student_id": student_id,
        "actor_id": actor_id,
        "week_start": week_start.isoformat(),
        "week_end": (week_start + timedelta(days=7)).isoformat(),
        **({"regenerate_plan_id": existing_plan["id"]} if existing_plan else {}),
    })
    if generation_key is None:
        current = await d1_adapter.call("/internal/plans/current", {
            "student_id": student_id,
            "actor_id": actor_id,
            "week_start": week_start.isoformat(),
        })
        if current.get("plan") is not None:
            raise HTTPException(status_code=409, detail="active_plan_exists")
    prepared = await prepare_week(snapshot, student_id, actor_id, week_start, existing_plan)
    generated, days, settings = prepared["generated"], prepared["days"], prepared["settings"]
    fixed, tz = prepared["fixed"], prepared["tz"]
    weekly_targets = prepared["weekly_targets"]
    fixed_minutes, fixed_by_subject = prepared["fixed_minutes"], prepared["fixed_by_subject"]
    learning_enabled, learning_missing_subjects = prepared["learning_enabled"], prepared["learning_missing_subjects"]
    ranked_subjects = prepared["ranked_subjects"]
    week_end = week_start + timedelta(days=6)
    allow_gemini = False
    if generated and gemini_client.configured():
        try:
            reservation = await d1_adapter.call("/internal/ai/quota/reserve", {
                "student_id": student_id, "actor_id": actor_id,
            })
            allow_gemini = reservation["allowed"] is True
        except (HTTPException, KeyError, TypeError) as exc:
            # Fail closed for paid AI requests; deterministic guidance still permits planning.
            logger.warning("gemini_quota request_id=%s status=unavailable error=%s",
                           request_id or "-", type(exc).__name__)
            allow_gemini = False
    generated = await enrich_tasks(generated, request_id=request_id, allow_gemini=allow_gemini)
    _validate_generated(generated, days, settings, fixed, tz)

    scheduled_by_subject = dict(fixed_by_subject)
    for task in generated:
        subject_id = task["subject_id"]
        scheduled_by_subject[subject_id] = scheduled_by_subject.get(subject_id, 0) + task["planned_minutes"]
    scheduled_weekly = fixed_minutes + sum(task["planned_minutes"] for task in generated)
    shortfall_reason = None
    if scheduled_weekly < weekly_targets.target_minutes:
        maximum_capacity = fixed_minutes + sum(slot.minutes for day in days for slot in day.study_slots)
        if maximum_capacity < weekly_targets.target_minutes:
            shortfall_reason = "INSUFFICIENT_TIME"
        elif not any(item["remaining"] >= settings.minimum_session_minutes for item in ranked_subjects):
            shortfall_reason = "NO_ELIGIBLE_TOPICS"
        else:
            shortfall_reason = "MINIMUM_SESSION"
        if learning_enabled:
            shortfall_reason = "LEARNING_CONTENT_UNAVAILABLE" if learning_missing_subjects else "INSUFFICIENT_STUDY_CAPACITY"
    summary = goal_summary(
        weekly_targets, scheduled_weekly, scheduled_by_subject,
        {subject["subject_id"]: subject["name"] for subject in snapshot["subjects"]},
        shortfall_reason,
    )

    plan_id = existing_plan["id"] if existing_plan else str(uuid.uuid4())
    plan_data = {
        "id": plan_id,
        "student_id": student_id,
        "actor_id": actor_id,
        "week_start": week_start.isoformat(),
        "week_end": week_end.isoformat(),
        "title": f"Kế hoạch tuần {week_start.strftime('%d/%m/%Y')}",
        "generation_notes": f"{PLANNER_VERSION}; fixed slots; {'learning units evidence-v2' if learning_enabled else 'curriculum topics only'}",
        "goal_summary": summary,
        "input_revision": snapshot["input_revision"],
    }
    task_data = [{
        "id": task["id"], "subject_id": task["subject_id"], "topic_id": task["topic_id"],
        "title": f"{task['subject_name']}: {task['topic_title']}",
        "scheduled_start": task["start"], "scheduled_end": task["end"],
        "planned_minutes": task["planned_minutes"], "priority": task["priority"],
        "reason_code": task["reason_code"],
        "method": task["method"], "description": task["description"],
        "ai_reason": task["ai_reason"], "ai_status": task["ai_status"],
        **{key: task[key] for key in ("learning_unit_id", "learning_unit_version_id", "content_snapshot_hash",
                                      "completion_policy", "task_type", "learning_unit_title") if key in task},
    } for task in generated]
    if existing_plan:
        await d1_adapter.call("/internal/plans/regenerate", {
            "plan": plan_data,
            "tasks": task_data,
            "generation_key": generation_key,
            "expected_generation_key": expected_generation_key,
            "command_token": str(uuid.uuid4()),
            "content_preview": app_settings.LEARNING_CONTENT_PREVIEW
            and app_settings.ENVIRONMENT in {"development", "test"},
        })
        refreshed = await d1_adapter.call("/internal/plans/current", {
            "student_id": student_id,
            "actor_id": actor_id,
            "week_start": week_start.isoformat(),
        })
        if refreshed.get("plan") is None:
            raise HTTPException(status_code=503, detail="Regenerated plan could not be loaded")
        return GeneratedPlanRead.model_validate(refreshed["plan"]).model_dump(mode="json")
    await d1_adapter.call("/internal/plans/create", {"plan": plan_data, "tasks": task_data,
                                                 "content_preview": app_settings.LEARNING_CONTENT_PREVIEW
                                                 and app_settings.ENVIRONMENT in {"development", "test"}})
    response = GeneratedPlanRead.model_validate({
        "id": plan_id, "student_id": student_id, "week_start": week_start,
        "week_end": week_end, "planner_version": PLANNER_VERSION, "tasks": generated,
        "total_minutes": sum(task["planned_minutes"] for task in generated),
        "goal_summary": summary,
    })
    return response.model_dump(mode="json")
