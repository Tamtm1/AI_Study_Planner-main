"""Weekly availability subtraction and bounded study session generation."""

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from app.schemas.planner_inputs import StudentSettings, WeeklySlot
from app.services.planner.intervals import Interval, ceil_minute, clip, merge, subtract


@dataclass(frozen=True)
class DayPreview:
    date: date
    free_windows: list[Interval]
    study_slots: list[Interval]
    allocation_windows: list[Interval] | None = None
    existing_minutes: int = 0


def _time(value: str) -> time:
    return time.fromisoformat(value)


def _local(day: date, clock: str, tz: ZoneInfo) -> datetime:
    return datetime.combine(day, _time(clock), tzinfo=tz).astimezone(timezone.utc)


def _day_bounds(day: date, tz: ZoneInfo) -> Interval:
    start = datetime.combine(day, time.min, tzinfo=tz).astimezone(timezone.utc)
    end = datetime.combine(day + timedelta(days=1), time.min, tzinfo=tz).astimezone(timezone.utc)
    return Interval(start, end)


def _recurring(day: date, rows: list[WeeklySlot], tz: ZoneInfo) -> list[Interval]:
    return [Interval(_local(day, row.start_time, tz), _local(day, row.end_time, tz))
            for row in rows if row.weekday == day.weekday()]


def _sleep(day: date, settings: StudentSettings, tz: ZoneInfo) -> list[Interval]:
    start, end = settings.sleep_start, settings.sleep_end
    if start < end:
        return [Interval(_local(day, start, tz), _local(day, end, tz))]
    previous_night = Interval(_local(day - timedelta(days=1), start, tz), _local(day, end, tz))
    current_night = Interval(_local(day, start, tz), _local(day + timedelta(days=1), end, tz))
    return [previous_night, current_night]


def _slots(windows: list[Interval], settings: StudentSettings,
           existing_minutes: int = 0) -> list[Interval]:
    output: list[Interval] = []
    budget = settings.max_daily_minutes - existing_minutes
    last_end: datetime | None = None
    continuous = 0
    minimum = settings.minimum_session_minutes
    break_length = timedelta(minutes=settings.break_minutes)
    for window in windows:
        cursor = window.start
        if last_end is not None:
            natural_gap = cursor - last_end
            if natural_gap > timedelta(0):
                continuous = 0
            if break_length and natural_gap < break_length:
                cursor = last_end + break_length
        while budget >= minimum and cursor + timedelta(minutes=minimum) <= window.end:
            remaining_continuous = settings.max_continuous_minutes - continuous
            if remaining_continuous < minimum:
                break
            duration = min(settings.session_minutes, budget, remaining_continuous,
                           int((window.end - cursor).total_seconds() // 60))
            if duration < minimum:
                break
            end = cursor + timedelta(minutes=duration)
            output.append(Interval(cursor, end))
            budget -= duration
            continuous += duration
            last_end = end
            if break_length:
                cursor = end + break_length
                continuous = 0
            else:
                cursor = end
        if budget < minimum:
            break
    return output


def preview_week(
    week_start: date,
    timezone_name: str,
    settings: StudentSettings,
    availability: list[WeeklySlot],
    school: list[WeeklySlot],
    extra: list[WeeklySlot],
    blocked: list[WeeklySlot],
    fixed_tasks: list[Interval] | None = None,
    now: datetime | None = None,
) -> list[DayPreview]:
    """Return each day's free windows and study slots in chronological UTC order."""
    tz = ZoneInfo(timezone_name)
    instant = ceil_minute(now or datetime.now(timezone.utc))
    fixed = fixed_tasks or []
    # A retained task is a study session: leave a real pause on either side.
    # With a zero configured break, one minute is enough to reset a continuous run.
    pause = timedelta(minutes=settings.break_minutes or 1)
    fixed_with_pause = [Interval(task.start - pause, task.end + pause) for task in fixed]
    days: list[DayPreview] = []
    for offset in range(7):
        day = week_start + timedelta(days=offset)
        bounds = _day_bounds(day, tz)
        if instant >= bounds.end:
            days.append(DayPreview(day, [], []))
            continue
        available = _recurring(day, availability, tz)
        fixed_today = [part for task in fixed if (part := clip(task, bounds)) is not None]
        unavailable = [*_recurring(day, school, tz), *_recurring(day, extra, tz),
                       *_recurring(day, blocked, tz), *_sleep(day, settings, tz), *fixed_today]
        free = subtract(available, unavailable)
        if instant > bounds.start:
            free = [part for window in free if (part := clip(window, Interval(instant, bounds.end))) is not None]
        free = [part for window in free if (part := clip(window, bounds)) is not None]
        slot_windows = subtract(free, fixed_with_pause)
        days.append(DayPreview(day, merge(free), _slots(
            slot_windows, settings, sum(task.minutes for task in fixed_today)),
            slot_windows, sum(task.minutes for task in fixed_today)))
    return days
