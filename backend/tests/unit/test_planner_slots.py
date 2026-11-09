"""Constraint and slot behavior independent of D1 and the system clock."""

from datetime import date, datetime, timedelta, timezone

from app.schemas.planner_inputs import StudentSettings, WeeklySlot
from app.services.planner.intervals import Interval, merge, subtract
from app.services.planner.slots import preview_week

MONDAY = date(2026, 9, 28)
FUTURE_NOW = datetime(2026, 9, 27, tzinfo=timezone.utc)


def window(day: int, start: str, end: str) -> WeeklySlot:
    return WeeklySlot(weekday=day, start_time=start, end_time=end)


def test_merge_and_subtract_use_half_open_intervals():
    def interval(start: int, end: int) -> Interval:
        return Interval(datetime(2026, 9, 28, start, tzinfo=timezone.utc),
                        datetime(2026, 9, 28, end, tzinfo=timezone.utc))

    assert merge([interval(10, 11), interval(11, 12)]) == [interval(10, 12)]
    assert subtract([interval(10, 12)], [interval(9, 10), interval(11, 13)]) == [interval(10, 11)]
    assert subtract([interval(10, 12)], [interval(10, 12)]) == []


def test_tuesday_acceptance_example_only_uses_20_to_21():
    days = preview_week(
        MONDAY, "Asia/Ho_Chi_Minh", StudentSettings(),
        availability=[window(1, "18:00", "21:00")],
        school=[], extra=[window(1, "18:00", "19:30")],
        blocked=[window(1, "19:30", "20:00")], now=FUTURE_NOW,
    )
    tuesday = days[1]
    assert [(w.start.hour, w.end.hour) for w in tuesday.free_windows] == [(13, 14)]
    assert [(s.start.hour, s.start.minute, s.end.hour, s.end.minute)
            for s in tuesday.study_slots] == [(13, 0, 13, 30), (13, 40, 14, 0)]
    assert sum(slot.minutes for slot in tuesday.study_slots) == 50


def test_sleep_spanning_midnight_is_subtracted():
    days = preview_week(
        MONDAY, "Asia/Ho_Chi_Minh", StudentSettings(),
        availability=[window(0, "00:00", "07:00")], school=[], extra=[], blocked=[],
        now=FUTURE_NOW,
    )
    monday = days[0]
    assert len(monday.free_windows) == 1
    assert monday.free_windows[0].start.isoformat() == "2026-09-27T23:30:00+00:00"
    assert monday.free_windows[0].end.isoformat() == "2026-09-28T00:00:00+00:00"
    assert [slot.minutes for slot in monday.study_slots] == [30]


def test_fixed_task_splits_available_window():
    fixed = Interval(datetime(2026, 9, 28, 13, 15, tzinfo=timezone.utc),
                     datetime(2026, 9, 28, 13, 45, tzinfo=timezone.utc))
    days = preview_week(MONDAY, "Asia/Ho_Chi_Minh", StudentSettings(),
                        availability=[window(0, "20:00", "21:00")], school=[], extra=[],
                        blocked=[], fixed_tasks=[fixed], now=FUTURE_NOW)
    assert [window.minutes for window in days[0].free_windows] == [15, 15]
    assert days[0].study_slots == []  # Neither side can fit a 15-minute session plus the required break.


def test_fixed_task_consumes_daily_study_budget():
    fixed = Interval(datetime(2026, 9, 28, 11, tzinfo=timezone.utc),
                     datetime(2026, 9, 28, 11, 45, tzinfo=timezone.utc))
    settings = StudentSettings(max_daily_minutes=60)
    days = preview_week(MONDAY, "Asia/Ho_Chi_Minh", settings,
                        availability=[window(0, "18:00", "21:00")], school=[], extra=[],
                        blocked=[], fixed_tasks=[fixed], now=FUTURE_NOW)
    assert [slot.minutes for slot in days[0].study_slots] == [15]


def test_daily_limit_break_and_short_remainder():
    settings = StudentSettings(max_daily_minutes=55, session_minutes=30,
                               break_minutes=10, minimum_session_minutes=15)
    days = preview_week(MONDAY, "Asia/Ho_Chi_Minh", settings,
                        availability=[window(0, "18:00", "20:00")],
                        school=[], extra=[], blocked=[], now=FUTURE_NOW)
    assert [slot.minutes for slot in days[0].study_slots] == [30, 25]
    assert days[0].study_slots[1].start - days[0].study_slots[0].end == timedelta(minutes=10)


def test_zero_break_stops_at_continuous_limit():
    settings = StudentSettings(max_daily_minutes=180, session_minutes=30,
                               break_minutes=0, max_continuous_minutes=60)
    days = preview_week(MONDAY, "Asia/Ho_Chi_Minh", settings,
                        availability=[window(0, "18:00", "21:00")],
                        school=[], extra=[], blocked=[], now=FUTURE_NOW)
    assert [slot.minutes for slot in days[0].study_slots] == [30, 30]


def test_today_starts_at_next_full_minute():
    now = datetime(2026, 9, 28, 11, 5, 30, tzinfo=timezone.utc)
    days = preview_week(MONDAY, "Asia/Ho_Chi_Minh", StudentSettings(),
                        availability=[window(0, "18:00", "19:00")],
                        school=[], extra=[], blocked=[], now=now)
    assert days[0].free_windows[0].start.isoformat() == "2026-09-28T11:06:00+00:00"
    assert days[0].study_slots[0].start == days[0].free_windows[0].start
