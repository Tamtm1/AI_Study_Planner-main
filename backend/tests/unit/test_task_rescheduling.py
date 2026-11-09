"""Manual moves must obey availability, breaks, daily budgets and the original week."""

from copy import deepcopy

import pytest
from fastapi import HTTPException

from app.core.d1_adapter import d1_adapter
from app.schemas.tasks import TaskRescheduleRequest
from app.services.planner.reschedule_service import reschedule_task

CONTEXT = {"status": "pending", "student_id": "student", "timezone": "Asia/Ho_Chi_Minh",
           "week_start": "2030-01-07", "week_end": "2030-01-13", "estimated_minutes": 30}
SNAPSHOT = {"settings": {}, "input_revision": 7, "availability": [{"weekday": 0, "start_time": "18:00", "end_time": "21:00"}],
            "school": [], "extra": [], "blocked": [], "fixed_tasks": []}


def request(start):
    return TaskRescheduleRequest(event_id="57e52126-ac8c-4fbf-835d-216be85cd0f9", scheduled_start=start)


def adapter(monkeypatch, *, fixed=None, settings=None, school=None, context=None):
    saved = []
    snapshot = deepcopy(SNAPSHOT)
    snapshot["fixed_tasks"] = fixed or []
    snapshot["settings"] = settings or {}
    snapshot["school"] = school or []

    async def call(path, payload):
        if path.endswith("context"):
            return CONTEXT | (context or {})
        if path.endswith("inputs"):
            assert payload["reschedule_task_id"] == "task"
            return snapshot
        assert path.endswith("reschedule")
        saved.append(payload)
        return {"task_id": "task", "status": "pending", "idempotent": False}

    monkeypatch.setattr(d1_adapter, "call", call)
    return saved


@pytest.mark.asyncio
async def test_valid_move_keeps_duration_and_snapshot_revision(monkeypatch):
    saved = adapter(monkeypatch)
    await reschedule_task("task", "parent", request("2030-01-07T20:00:00+07:00"))
    assert saved[0]["scheduled_end"] == "2030-01-07T20:30+07:00"
    assert saved[0]["input_revision"] == 7


@pytest.mark.parametrize("start, options", [
    ("2030-01-07T17:00:00+07:00", {}),
    ("2030-01-07T20:55:00+07:00", {}),
    ("2030-01-14T20:00:00+07:00", {}),
    ("2030-01-07T18:10:00+07:00", {"school": [{"weekday": 0, "start_time": "18:00", "end_time": "19:00"}]}),
    ("2030-01-07T19:35:00+07:00", {"fixed": [{"scheduled_start": "2030-01-07T19:00:00+07:00", "scheduled_end": "2030-01-07T19:30:00+07:00"}]}),
    ("2030-01-07T20:00:00+07:00", {"settings": {"max_daily_minutes": 60}, "fixed": [{"scheduled_start": "2030-01-07T18:00:00+07:00", "scheduled_end": "2030-01-07T18:45:00+07:00"}]}),
    ("2030-01-07T20:00:00+07:00", {"settings": {"session_minutes": 20}}),
])
@pytest.mark.asyncio
async def test_invalid_move_never_writes(monkeypatch, start, options):
    saved = adapter(monkeypatch, **options)
    with pytest.raises(HTTPException) as raised:
        await reschedule_task("task", "parent", request(start))
    assert raised.value.status_code == 422
    assert saved == []


@pytest.mark.asyncio
async def test_already_started_session_cannot_move(monkeypatch):
    saved = adapter(monkeypatch, context={"status": "in_progress"})
    with pytest.raises(HTTPException) as raised:
        await reschedule_task("task", "parent", request("2030-01-07T20:00:00+07:00"))
    assert raised.value.status_code == 409
    assert saved == []
