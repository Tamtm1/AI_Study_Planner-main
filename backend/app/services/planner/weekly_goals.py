"""Interpret parent goals as a weekly study-time target, separate from hard limits."""

from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from app.services.planner.intervals import Interval, clip

DEFAULT_WEEKLY_MINUTES = 5 * 60


@dataclass(frozen=True)
class WeeklyGoals:
    target_minutes: int
    subject_targets: dict[str, int]
    source: str


def weekly_goals(goals: list[dict], selected_subject_ids: set[str]) -> WeeklyGoals:
    """General goals set the total; repeated subject goals use the largest target."""
    general_targets: list[int] = []
    subject_targets: dict[str, int] = {}
    for goal in goals:
        hours = goal.get("weekly_hours_target")
        if not isinstance(hours, int) or isinstance(hours, bool) or not 1 <= hours <= 40:
            raise ValueError("Invalid weekly study target")
        minutes = hours * 60
        subject_id = goal.get("subject_id")
        if subject_id is None:
            general_targets.append(minutes)
        elif subject_id in selected_subject_ids:
            subject_targets[subject_id] = max(subject_targets.get(subject_id, 0), minutes)

    if general_targets:
        total = max(general_targets)
        if sum(subject_targets.values()) > total:
            raise ValueError("Subject targets exceed the general weekly target")
        return WeeklyGoals(total, subject_targets, "goal")
    return WeeklyGoals(max(DEFAULT_WEEKLY_MINUTES, sum(subject_targets.values())),
                       subject_targets, "subject_goals" if subject_targets else "default")


def goal_summary(targets: WeeklyGoals, scheduled_minutes: int,
                 scheduled_by_subject: dict[str, int], subject_names: dict[str, str],
                 shortfall_reason: str | None = None) -> dict:
    """Persist a snapshot of target and shortfall with the generated plan."""
    return {
        "source": targets.source,
        "target_minutes": targets.target_minutes,
        "scheduled_minutes": scheduled_minutes,
        "shortfall_minutes": max(0, targets.target_minutes - scheduled_minutes),
        "shortfall_reason": shortfall_reason if scheduled_minutes < targets.target_minutes else None,
        "subjects": [{
            "subject_id": subject_id,
            "subject_name": subject_names.get(subject_id, "Môn học"),
            "target_minutes": target,
            "scheduled_minutes": scheduled_by_subject.get(subject_id, 0),
            "shortfall_minutes": max(0, target - scheduled_by_subject.get(subject_id, 0)),
        } for subject_id, target in sorted(targets.subject_targets.items())],
    }


def fixed_study_minutes(rows: list[dict], intervals: list[Interval],
                        week_start: date, tz: ZoneInfo) -> tuple[int, dict[str, int]]:
    """Count retained sessions once, clipped to this local calendar week."""
    week_bounds = Interval(
        datetime.combine(week_start, datetime.min.time(), tzinfo=tz).astimezone(timezone.utc),
        datetime.combine(week_start + timedelta(days=7), datetime.min.time(),
                         tzinfo=tz).astimezone(timezone.utc),
    )
    total = 0
    by_subject: dict[str, int] = {}
    for row, interval in zip(rows, intervals):
        part = clip(interval, week_bounds)
        if part is None:
            continue
        total += part.minutes
        if row.get("subject_id"):
            subject_id = row["subject_id"]
            by_subject[subject_id] = by_subject.get(subject_id, 0) + part.minutes
    return total, by_subject
