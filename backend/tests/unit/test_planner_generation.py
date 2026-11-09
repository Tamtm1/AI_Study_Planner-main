"""Planner priority and allocation safety rules."""

from copy import deepcopy
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest
from fastapi import HTTPException

from app.schemas.planner_inputs import StudentSettings
from app.services.planner.generation import (
    _allocate_tasks,
    _priority,
    _topic_pending,
    _validate_generated,
    generate_week,
)
from app.services.planner.intervals import Interval
from app.services.planner.slots import DayPreview
from app.services.planner.weekly_goals import (
    fixed_study_minutes,
    goal_summary,
    weekly_goals,
)


def subject(**changes):
    return {
        "subject_id": "math", "priority_override": None, "strength_level": None,
        "is_weak_subject": False, "is_goal_subject": False, **changes,
    }


@pytest.mark.asyncio
async def test_generate_rejects_existing_week_before_calling_ai(monkeypatch):
    calls = []

    async def existing_plan(path, payload):
        calls.append(path)
        assert payload["week_start"] == "2026-09-28"
        return {"plan": {"id": "already-created"}} if path == "/internal/plans/current" else {}

    monkeypatch.setattr("app.services.planner.generation.d1_adapter.call", existing_plan)
    with pytest.raises(HTTPException) as error:
        await generate_week("student", "parent", date(2026, 9, 28))
    assert error.value.status_code == 409
    assert error.value.detail == "active_plan_exists"
    assert calls == ["/internal/planner/inputs", "/internal/plans/current"]


def test_priority_uses_mastery_deadline_and_extra_class_time():
    today = date(2026, 9, 28)
    goal = {"subject_id": "math", "target_date": "2026-10-02"}
    score, reason = _priority(subject(is_weak_subject=True), [goal], 40, 120, today)
    assert score == 64  # 10 target gap + 25 weak + 20 goal + 15 urgent - 6 extra
    assert reason == "WEAK_SUBJECT"
    assert _priority(subject(), [], None, 0, today) == (0, "CURRICULUM_ORDER")
    assert _priority(subject(priority_override=100), [], 100, 600, today)[0] == 100
    assert _priority(subject(), [{"subject_id": None, "target_date": None}], None, 0,
                     today) == (20, "GOAL_SUBJECT")


def test_validator_rejects_overlap_and_outside_slots():
    start = datetime(2026, 9, 28, 13, tzinfo=timezone.utc)
    slot = Interval(start, start + timedelta(minutes=30))
    other = Interval(start + timedelta(minutes=40), start + timedelta(minutes=60))
    days = [DayPreview(start.date(), [slot, other], [slot, other])]
    settings = StudentSettings()

    def task(at: datetime, minutes: int):
        return {"start": at.isoformat(), "end": (at + timedelta(minutes=minutes)).isoformat(),
                "planned_minutes": minutes}

    _validate_generated([task(start, 30), task(other.start, 20)], days, settings)
    for invalid in (
        [task(start, 30), task(start + timedelta(minutes=10), 20)],
        [task(start + timedelta(minutes=20), 20)],
        [task(start, 10)],
    ):
        with pytest.raises(HTTPException) as error:
            _validate_generated(invalid, days, settings)
        assert error.value.status_code == 503


def test_validator_enforces_daily_budget_even_with_valid_individual_slots():
    start = datetime(2026, 9, 28, 13, tzinfo=timezone.utc)
    slots = [Interval(start + timedelta(minutes=40 * i), start + timedelta(minutes=40 * i + 30))
             for i in range(3)]
    days = [DayPreview(start.date(), slots, slots)]
    tasks = [{"start": slot.start.isoformat(), "end": slot.end.isoformat(),
              "planned_minutes": 30} for slot in slots]
    with pytest.raises(HTTPException, match="daily limit"):
        _validate_generated(tasks, days, StudentSettings(max_daily_minutes=60))


def test_validator_counts_retained_tasks_in_daily_and_continuous_limits():
    start = datetime(2026, 9, 28, 13, tzinfo=timezone.utc)
    fixed = Interval(start, start + timedelta(minutes=45))
    slot = Interval(fixed.end, fixed.end + timedelta(minutes=30))
    days = [DayPreview(start.date(), [slot], [slot])]
    task = {"start": slot.start.isoformat(), "end": slot.end.isoformat(),
            "planned_minutes": 30}
    with pytest.raises(HTTPException, match="daily limit"):
        _validate_generated([task], days, StudentSettings(max_daily_minutes=60),
                            [fixed], ZoneInfo("Asia/Ho_Chi_Minh"))
    with pytest.raises(HTTPException, match="continuous limit"):
        _validate_generated([task], days,
                            StudentSettings(max_daily_minutes=120, max_continuous_minutes=60,
                                            break_minutes=0), [fixed], ZoneInfo("Asia/Ho_Chi_Minh"))


def test_allocation_is_repeatable_and_respects_topic_budget():
    start = datetime(2026, 9, 28, 13, tzinfo=timezone.utc)
    slots = [Interval(start + timedelta(minutes=40 * i), start + timedelta(minutes=40 * i + 30))
             for i in range(3)]
    days = [DayPreview(start.date(), slots, slots)]
    candidates = [
        {"subject": {"subject_id": "math", "name": "Toán"},
         "topic": {"id": "fractions", "title": "Phân số", "learning_objective": "Tính phân số"},
         "score": 80, "reason": "LOW_MASTERY", "remaining": 60},
        {"subject": {"subject_id": "literature", "name": "Ngữ văn"},
         "topic": {"id": "poetry", "title": "Thơ", "learning_objective": "Đọc hiểu thơ"},
         "score": 75, "reason": "CURRICULUM_ORDER", "remaining": 30},
    ]
    settings = StudentSettings(max_daily_minutes=90)
    first = _allocate_tasks(days, deepcopy(candidates), settings, ZoneInfo("Asia/Ho_Chi_Minh"))
    second = _allocate_tasks(days, deepcopy(candidates), settings, ZoneInfo("Asia/Ho_Chi_Minh"))
    def schedule(tasks):
        return [(item["subject_id"], item["topic_id"], item["start"], item["end"])
                for item in tasks]

    assert schedule(first) == schedule(second)
    assert [item["subject_id"] for item in first] == ["math", "literature", "math"]
    assert sum(item["planned_minutes"] for item in first) == 90
    _validate_generated(first, days, settings)


def test_allocation_uses_distinct_topics_before_repeating_one_in_a_day():
    start = datetime(2026, 10, 5, 12, tzinfo=timezone.utc)
    slots = [Interval(start + timedelta(minutes=40 * i),
                      start + timedelta(minutes=40 * i + 30)) for i in range(4)]
    days = [DayPreview(start.date(), slots, slots)]
    candidates = [{
        "subject": {"subject_id": "math", "name": "Toán"},
        "topic": {"id": f"math-{index}", "title": f"Chủ đề {index}",
                  "learning_objective": f"Học chủ đề {index}"},
        "score": 80, "reason": "GOAL_SUBJECT", "remaining": 120,
    } for index in range(4)]
    settings = StudentSettings()

    tasks = _allocate_tasks(days, deepcopy(candidates), settings, ZoneInfo("Asia/Ho_Chi_Minh"))

    assert [task["topic_id"] for task in tasks] == [
        "math-0", "math-1", "math-2", "math-3",
    ]
    assert sum(task["planned_minutes"] for task in tasks) == 120
    _validate_generated(tasks, days, settings)

    retained = {start.astimezone(ZoneInfo("Asia/Ho_Chi_Minh")).date(): {"math-0"}}
    regenerated = _allocate_tasks(days, deepcopy(candidates), settings,
                                  ZoneInfo("Asia/Ho_Chi_Minh"), retained)
    assert [task["topic_id"] for task in regenerated[:3]] == ["math-1", "math-2", "math-3"]


def test_weekly_goals_do_not_add_general_and_subject_hours_twice():
    goals = [
        {"subject_id": None, "weekly_hours_target": 4},
        {"subject_id": "math", "weekly_hours_target": 2},
        {"subject_id": "math", "weekly_hours_target": 1},
    ]
    targets = weekly_goals(goals, {"math", "literature"})
    assert targets.target_minutes == 240
    assert targets.subject_targets == {"math": 120}
    summary = goal_summary(targets, 180, {"math": 90}, {"math": "Toán"}, "INSUFFICIENT_TIME")
    assert summary["shortfall_minutes"] == 60
    assert summary["subjects"][0]["shortfall_minutes"] == 30
    with pytest.raises(ValueError, match="exceed"):
        weekly_goals(goals + [{"subject_id": "literature", "weekly_hours_target": 3}],
                     {"math", "literature"})
    assert weekly_goals([], {"math"}).target_minutes == 300


def test_allocation_spreads_weekly_target_across_available_days():
    monday = datetime(2026, 9, 28, 19, tzinfo=timezone.utc)
    days = []
    for offset in range(4):
        start = monday + timedelta(days=offset)
        slots = [Interval(start + timedelta(minutes=40 * index),
                          start + timedelta(minutes=40 * index + 30)) for index in range(3)]
        days.append(DayPreview(start.date(), slots, slots))
    candidates = [{
        "subject": {"subject_id": "math", "name": "Toán"},
        "topic": {"id": "fractions", "title": "Phân số", "learning_objective": "Tính phân số"},
        "score": 80, "reason": "GOAL_SUBJECT", "remaining": 180,
    }]
    tasks = _allocate_tasks(days, deepcopy(candidates), StudentSettings(), ZoneInfo("UTC"),
                            weekly_minutes_limit=120)
    assert [task["start"][:10] for task in tasks] == [day.date.isoformat() for day in days]
    assert sum(task["planned_minutes"] for task in tasks) == 120
    _validate_generated(tasks, days, StudentSettings(), tz=ZoneInfo("UTC"))

    one_day = _allocate_tasks(days[:1], deepcopy(candidates), StudentSettings(),
                              ZoneInfo("UTC"), weekly_minutes_limit=90)
    assert len(one_day) == 3 and len({task["start"][:10] for task in one_day}) == 1


def test_subject_target_deficit_has_priority_over_unrelated_high_score():
    start = datetime(2026, 9, 28, 19, tzinfo=timezone.utc)
    slot = Interval(start, start + timedelta(minutes=30))
    days = [DayPreview(start.date(), [slot], [slot])]
    candidates = [
        {"subject": {"subject_id": "math", "name": "Toán"},
         "topic": {"id": "algebra", "title": "Đại số", "learning_objective": "Giải toán"},
         "score": 95, "reason": "GOAL_SUBJECT", "remaining": 30},
        {"subject": {"subject_id": "literature", "name": "Ngữ văn"},
         "topic": {"id": "poetry", "title": "Thơ", "learning_objective": "Đọc thơ"},
         "score": 30, "reason": "CURRICULUM_ORDER", "remaining": 30},
    ]
    tasks = _allocate_tasks(days, deepcopy(candidates), StudentSettings(), ZoneInfo("UTC"),
                            weekly_minutes_limit=30,
                            subject_targets={"math": 60, "literature": 60},
                            fixed_by_subject={"math": 60})
    assert [task["subject_id"] for task in tasks] == ["literature"]


@pytest.mark.parametrize("explicit_math_target", [False, True])
def test_week_allocation_balances_selected_subjects_without_overriding_explicit_goals(explicit_math_target):
    monday = datetime(2026, 10, 5, 17, tzinfo=timezone.utc)
    days = []
    for offset in range(6):
        start = monday + timedelta(days=offset)
        slots = [Interval(start + timedelta(minutes=40 * index),
                          start + timedelta(minutes=40 * index + 30)) for index in range(3)]
        days.append(DayPreview(start.date(), slots, slots))
    candidates = [{
        "subject": {"subject_id": name, "name": name},
        "topic": {"id": f"{name}-{index}", "title": f"{name} {index}",
                  "learning_objective": "Practice"},
        "score": 60 if name == "math" else 30,
        "reason": "WEAK_SUBJECT" if name == "math" else "CURRICULUM_ORDER",
        "remaining": 300,
    } for name in ("math", "english", "literature", "science") for index in range(3)]
    options = {"weekly_minutes_limit": 420,
               "subject_targets": {"math": 420} if explicit_math_target else {}}
    tasks = _allocate_tasks(days, deepcopy(candidates), StudentSettings(), ZoneInfo("UTC"), **options)
    again = _allocate_tasks(days, deepcopy(candidates), StudentSettings(), ZoneInfo("UTC"), **options)
    assert [(task["subject_id"], task["topic_id"], task["start"]) for task in tasks] == [
        (task["subject_id"], task["topic_id"], task["start"]) for task in again]
    totals = {}
    for task in tasks:
        totals[task["subject_id"]] = totals.get(task["subject_id"], 0) + task["planned_minutes"]
    assert sum(totals.values()) == 420
    if explicit_math_target:
        assert totals == {"math": 420}
    else:
        assert set(totals) == {"math", "english", "literature", "science"}
        assert totals["math"] > max(totals[name] for name in totals if name != "math")
    _validate_generated(tasks, days, StudentSettings(), tz=ZoneInfo("UTC"))


def test_allocation_counts_retained_subject_minutes_when_balancing_the_week():
    start = datetime(2026, 10, 5, 17, tzinfo=timezone.utc)
    slot = Interval(start, start + timedelta(minutes=30))
    candidates = [{
        "subject": {"subject_id": name, "name": name},
        "topic": {"id": name, "title": name, "learning_objective": "Practice"},
        "score": score, "reason": "CURRICULUM_ORDER", "remaining": 120,
    } for name, score in (("math", 60), ("english", 30))]
    tasks = _allocate_tasks([DayPreview(start.date(), [slot], [slot])], candidates,
                            StudentSettings(), ZoneInfo("UTC"), weekly_minutes_limit=30,
                            fixed_by_subject={"math": 180})
    assert tasks[0]["subject_id"] == "english"


def test_fixed_study_minutes_clip_at_local_week_boundary():
    interval = Interval(datetime(2026, 9, 27, 23, 30, tzinfo=timezone.utc),
                        datetime(2026, 9, 28, 0, 30, tzinfo=timezone.utc))
    total, subjects = fixed_study_minutes([{"subject_id": "math"}], [interval],
                                          date(2026, 9, 28), ZoneInfo("UTC"))
    assert total == 30
    assert subjects == {"math": 30}


def test_target_level_changes_topic_eligibility_and_progress_gap():
    topic = {"mastery": 70, "next_review_at": None}
    assert not _topic_pending(topic, subject(target_level=3), date(2030, 1, 13))
    assert _topic_pending(topic, subject(target_level=5), date(2030, 1, 13))
    assert _topic_pending(topic, subject(), date(2030, 1, 13))
    assert _priority(subject(target_level=3), [], 70, 0, date(2030, 1, 7))[0] == 0
    assert _priority(subject(target_level=5), [], 70, 0, date(2030, 1, 7))[0] == 7.5


def test_mastered_review_waits_until_due_day_even_when_earlier_days_have_space():
    start = datetime(2030, 1, 7, 19, tzinfo=timezone.utc)
    days = [DayPreview((start + timedelta(days=i)).date(), [],
                      [Interval(start + timedelta(days=i), start + timedelta(days=i, minutes=30))]) for i in range(7)]
    topic = {"id": "review", "title": "Review", "learning_objective": "Recall", "mastery": 90}
    candidate = {"subject": {"subject_id": "math", "name": "Toán"}, "topic": topic,
                 "score": 80, "reason": "CURRICULUM_ORDER", "remaining": 30,
                 "review_date": date(2030, 1, 13), "not_before": date(2030, 1, 13)}
    tasks = _allocate_tasks(days, [candidate], StudentSettings(), ZoneInfo("UTC"))
    assert len(tasks) == 1 and tasks[0]["start"].startswith("2030-01-13")
    assert tasks[0]["reason_code"] == "REVIEW_DUE"


def test_unmastered_practice_before_review_date_has_a_practice_reason():
    start = datetime(2030, 1, 7, 19, tzinfo=timezone.utc)
    topic = {"id": "practice", "title": "Practice", "learning_objective": "Practice", "mastery": 30}
    candidate = {"subject": {"subject_id": "math", "name": "Toán", "strength_level": 2, "target_level": 5},
                 "topic": topic, "score": 50, "reason": "LOW_MASTERY", "remaining": 30,
                 "review_date": date(2030, 1, 13), "not_before": None, "grade": 6}
    tasks = _allocate_tasks([DayPreview(start.date(), [], [Interval(start, start + timedelta(minutes=30))])],
                            [candidate], StudentSettings(), ZoneInfo("UTC"))
    assert tasks[0]["reason_code"] == "LOW_MASTERY"
    assert tasks[0]["learner_context"]["grade"] == 6
    assert tasks[0]["learner_context"]["target_level"] == 5
