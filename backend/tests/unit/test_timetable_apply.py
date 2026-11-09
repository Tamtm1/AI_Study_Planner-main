import time
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest
from fastapi import HTTPException, Response
from sqlalchemy import select

from app.api.v1.timetable_import import ApplyTimetablePayload, apply_timetable
from app.models.timetable import DayOfWeek, TimetableSlot


@pytest.mark.asyncio
@pytest.mark.parametrize("mode", ["replace", "merge"])
async def test_apply_45_slots_and_metadata_use_one_command_without_ocr(mode):
    student_id, parent_id = uuid.uuid4(), uuid.uuid4()
    payload = ApplyTimetablePayload(mode=mode, image_url="https://example.invalid/timetable.png",
                                    title="Lịch lớp 3A3", slots=[
        {"weekday": day, "start_time": f"{7 + period:02d}:00", "end_time": f"{7 + period:02d}:45", "subject_name": "Toán"}
        for day in range(5) for period in range(9)
    ])
    response = Response()
    with (
        patch("app.api.v1.timetable_import.settings") as settings,
        patch("app.api.v1.timetable_import.d1_adapter.call", new_callable=AsyncMock,
              return_value={"success": True, "count": 45}) as command,
        patch("app.api.v1.timetable_import.timetable_ocr_service.extract_from_image_bytes", new_callable=AsyncMock) as ocr,
        patch("app.api.v1.timetable_import.cloudinary_service.upload_image", new_callable=AsyncMock) as upload,
    ):
        settings.DATA_BACKEND = "d1"
        result = await apply_timetable(student_id, payload, SimpleNamespace(id=parent_id), None, response)
    assert result["data"]["count"] == 45
    command.assert_awaited_once_with("/internal/schedules/school/import", {
        "student_id": str(student_id), "actor_id": str(parent_id), **payload.model_dump(mode="json"),
    })
    ocr.assert_not_awaited()
    upload.assert_not_awaited()
    assert "timetable_apply;dur=" in response.headers["Server-Timing"]
    assert response.headers["X-Timetable-Import-ID"]


@pytest.mark.asyncio
async def test_apply_failure_is_not_reported_as_success():
    with (
        patch("app.api.v1.timetable_import.settings") as settings,
        patch("app.api.v1.timetable_import.d1_adapter.call", new_callable=AsyncMock,
              side_effect=HTTPException(503, "Unavailable")),
    ):
        settings.DATA_BACKEND = "d1"
        payload = ApplyTimetablePayload(slots=[{
            "weekday": 0, "start_time": "07:15", "end_time": "08:00", "subject_name": "Toán",
        }])
        with pytest.raises(HTTPException) as caught:
            await apply_timetable(uuid.uuid4(), payload, SimpleNamespace(id=uuid.uuid4()), None)
    assert caught.value.status_code == 503


@pytest.mark.asyncio(loop_scope="session")
async def test_local_sqlite_apply_45_slots_commits_once_and_preserves_other_schedules(db_session):
    student_id, other_id = uuid.uuid4(), uuid.uuid4()
    for owner, kind in [(student_id, "school"), (student_id, "extra"), (other_id, "school")]:
        db_session.add(TimetableSlot(student_id=owner, day_of_week=DayOfWeek.MONDAY,
                                    start_time="06:00", end_time="06:45", subject_name="Old", slot_type=kind))
    await db_session.commit()
    payload = ApplyTimetablePayload(slots=[
        {"weekday": day, "start_time": f"{7 + period:02d}:00", "end_time": f"{7 + period:02d}:45", "subject_name": "Toán"}
        for day in range(5) for period in range(9)
    ])
    response = Response()
    with (
        patch("app.api.v1.timetable_import.settings.DATA_BACKEND", "sqlite"),
        patch("app.api.v1.timetable_import.d1_adapter.call", new_callable=AsyncMock) as command,
    ):
        started = time.perf_counter()
        result = await apply_timetable(student_id, payload, SimpleNamespace(id=uuid.uuid4()), db_session, response)
        print(f"Local SQLite ORM apply 45 slots: {(time.perf_counter() - started) * 1000:.1f} ms")
    command.assert_not_awaited()
    assert result["data"]["count"] == 45
    rows = list((await db_session.scalars(select(TimetableSlot).where(TimetableSlot.student_id == student_id))).all())
    assert sum(row.slot_type == "school" for row in rows) == 45
    assert sum(row.slot_type == "extra" for row in rows) == 1
    assert len((await db_session.scalars(select(TimetableSlot).where(TimetableSlot.student_id == other_id))).all()) == 1
