"""Interactive unit allocations must not recreate the four same-subject sessions bug."""

import random
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest

from app.schemas.planner_inputs import StudentSettings
from app.services.planner.generation import _allocate_tasks
from app.services.planner.intervals import Interval
from app.services.planner.slots import DayPreview


def candidates(subjects=("math",)):
    return [{"subject": {"subject_id": subject, "name": subject},
             "topic": {"id": f"topic-{subject}", "title": "Topic", "learning_objective": "Learn",
                       "_unit": {"id": f"unit-{subject}-{i}", "version_id": f"v-{subject}-{i}",
                                 "content_hash": "hash", "title": f"Unit {i}"}},
             "score": 80, "reason": "GOAL_SUBJECT", "remaining": 30}
            for subject in subjects for i in range(4)]


def day():
    start = datetime(2030, 1, 7, 12, tzinfo=timezone.utc)
    slots = [Interval(start+timedelta(minutes=40*i), start+timedelta(minutes=40*i+30)) for i in range(4)]
    return DayPreview(start.date(), slots, slots)


def test_only_one_new_unit_of_same_subject_on_one_day():
    tasks = _allocate_tasks([day()], candidates(), StudentSettings(), ZoneInfo("Asia/Ho_Chi_Minh"),
                            learning_constraints=True)
    assert len(tasks) == 1
    assert tasks[0]["completion_policy"] == "assessment_required"
    assert tasks[0]["learning_unit_id"] == "unit-math-0"


def test_daily_session_cap_counts_retained_work():
    tasks = _allocate_tasks([day()], candidates(("math", "english", "science", "literature")),
                            StudentSettings(), ZoneInfo("Asia/Ho_Chi_Minh"), learning_constraints=True,
                            fixed_rows=[{"scheduled_start": "2030-01-07T18:00:00+07:00", "subject_id": "arts"}])
    assert len(tasks) == 2 and len({task["subject_id"] for task in tasks}) == 2


def test_units_are_not_split_into_incomplete_sessions():
    data = candidates()
    data[0]["remaining"] = 60
    tasks = _allocate_tasks([day()], data[:1], StudentSettings(), ZoneInfo("UTC"), learning_constraints=True)
    assert tasks == []


def test_later_fixed_neighbor_blocks_same_subject_and_short_rest():
    fixed = [{"scheduled_start": "2030-01-07T12:40:00+00:00",
              "scheduled_end": "2030-01-07T13:10:00+00:00", "subject_id": "math"}]
    tasks = _allocate_tasks([day()], candidates(("math", "english")), StudentSettings(), ZoneInfo("UTC"),
                            learning_constraints=True, fixed_rows=fixed)
    assert tasks[0]["subject_id"] == "english"
    assert tasks[0]["start"] == "2030-01-07T12:00+00:00"
    # The fixture slot at12:40 overlaps retained work and cannot get a second new task.
    assert not any(task["start"] == "2030-01-07T12:40+00:00" for task in tasks)


def test_due_reviews_do_not_starve_new_prerequisite_units():
    data = candidates()
    data[0].update(review_date=day().date, score=100)
    data[1].update(review_date=day().date, score=100)
    data[2]["score"] = 20
    days = [day()]
    for index in (1, 2):
        original = day()
        shift = timedelta(days=index)
        slots = [Interval(slot.start+shift, slot.end+shift) for slot in original.study_slots]
        days.append(DayPreview(original.date+shift, slots, slots))
    tasks = _allocate_tasks(days, data[:3], StudentSettings(), ZoneInfo("UTC"), learning_constraints=True)
    assert {task["learning_unit_id"] for task in tasks} == {"unit-math-0", "unit-math-1", "unit-math-2"}
    assert tasks[1]["task_type"] == "study"


@pytest.mark.parametrize("duration", [15, 20, 25, 30])
def test_pack_complete_units_using_their_actual_duration(duration):
    start = datetime(2030, 1, 7, 18, tzinfo=timezone.utc)
    window = Interval(start, start + timedelta(minutes=3 * duration + 20))
    data = candidates(("math", "english", "science"))
    for candidate in data:
        candidate["remaining"] = duration
    tasks = _allocate_tasks([DayPreview(start.date(), [window], [], [window])], data,
                            StudentSettings(), ZoneInfo("UTC"), learning_constraints=True,
                            weekly_minutes_limit=3 * duration)
    assert len(tasks) == 3
    assert sum(task["planned_minutes"] for task in tasks) == 3 * duration
    assert [datetime.fromisoformat(task["start"]) for task in tasks] == [start + timedelta(minutes=i * (duration + 10)) for i in range(3)]


def test_actual_duration_packing_respects_random_window_and_budget_invariants():
    rng = random.Random(17102026)
    start = datetime(2030, 1, 7, 18, tzinfo=timezone.utc)
    for _ in range(250):
        lengths = [rng.randint(15, 100), rng.randint(15, 100)]
        windows = [Interval(start, start + timedelta(minutes=lengths[0])),
                   Interval(start + timedelta(minutes=150), start + timedelta(minutes=150 + lengths[1]))]
        limit = rng.randint(1, 8)
        settings = StudentSettings(max_daily_minutes=rng.randint(30, 200), max_daily_sessions=limit)
        data = candidates(("math", "english", "science", "literature"))
        for candidate in data:
            candidate["remaining"] = rng.choice([15, 20, 25, 30])
        budget = rng.randint(15, 180)
        tasks = _allocate_tasks([DayPreview(start.date(), windows, [], windows)], deepcopy(data), settings,
                                ZoneInfo("UTC"), learning_constraints=True, weekly_minutes_limit=budget)
        # Independent minute-set oracle: includes forbidden rest minutes and both disjoint windows.
        allowed = {minute for window in windows for minute in range(int((window.start-start).total_seconds()//60), int((window.end-start).total_seconds()//60))}
        occupied = set()
        subjects = set()
        for task in tasks:
            at = int((datetime.fromisoformat(task["start"])-start).total_seconds()//60)
            minutes = set(range(at, at + task["planned_minutes"]))
            assert minutes <= allowed and not minutes & occupied
            occupied.update(range(at-10, at+task["planned_minutes"]+10))
            assert task["subject_id"] not in subjects
            subjects.add(task["subject_id"])
        assert len(tasks) <= limit
        assert sum(t["planned_minutes"] for t in tasks) <= min(budget, settings.max_daily_minutes)
