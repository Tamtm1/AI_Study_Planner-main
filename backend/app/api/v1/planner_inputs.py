"""D1 catalog and parent-maintained inputs for plan generation with SQLite dev fallback."""

import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_parent, get_current_user
from app.api.v1.subject_catalog import SUBJECT_CATALOG_BY_GRADE
from app.core.config import settings
from app.core.d1_adapter import d1_adapter
from app.core.database import get_db
from app.models.timetable import DayOfWeek, TimetableSlot
from app.models.user import User
from app.schemas.planner_inputs import (
    BlockedSlot,
    SchoolOrExtraSlot,
    StudentSettings,
    SubjectSelection,
    SubjectSelectionCreate,
    WeeklySlot,
)
from app.utils.response import ok

router = APIRouter(tags=["Planner inputs"])

DEFAULT_GRADE_SUBJECTS = [
    {"id": "00000000-0000-0000-0000-000000000001", "name": "Toán", "code": "toan"},
    {"id": "00000000-0000-0000-0000-000000000002", "name": "Ngữ văn", "code": "van"},
    {"id": "00000000-0000-0000-0000-000000000003", "name": "Tiếng Anh", "code": "anh"},
    {"id": "00000000-0000-0000-0000-000000000004", "name": "Khoa học tự nhiên", "code": "khtn"},
    {"id": "00000000-0000-0000-0000-000000000005", "name": "Lịch sử và Địa lí", "code": "lsdl"},
    {"id": "00000000-0000-0000-0000-000000000006", "name": "Tin học", "code": "tin"},
    {"id": "00000000-0000-0000-0000-000000000007", "name": "Công nghệ", "code": "congnghe"},
    {"id": "00000000-0000-0000-0000-000000000008", "name": "Giáo dục công dân", "code": "gdcd"},
]

DAY_MAP = {
    0: DayOfWeek.MONDAY,
    1: DayOfWeek.TUESDAY,
    2: DayOfWeek.WEDNESDAY,
    3: DayOfWeek.THURSDAY,
    4: DayOfWeek.FRIDAY,
    5: DayOfWeek.SATURDAY,
    6: DayOfWeek.SUNDAY,
}

REVERSE_DAY_MAP = {
    DayOfWeek.MONDAY: 0,
    DayOfWeek.TUESDAY: 1,
    DayOfWeek.WEDNESDAY: 2,
    DayOfWeek.THURSDAY: 3,
    DayOfWeek.FRIDAY: 4,
    DayOfWeek.SATURDAY: 5,
    DayOfWeek.SUNDAY: 6,
    "monday": 0,
    "tuesday": 1,
    "wednesday": 2,
    "thursday": 3,
    "friday": 4,
    "saturday": 5,
    "sunday": 6,
}


@router.get("/subjects")
async def list_subjects(grade: Annotated[int, Query(ge=6, le=9)], _: Annotated[User, Depends(get_current_user)]):
    if settings.DATA_BACKEND != "d1":
        return ok(data=SUBJECT_CATALOG_BY_GRADE.get(str(grade), SUBJECT_CATALOG_BY_GRADE.get(grade, [])))
    return ok(data=(await d1_adapter.call("/internal/catalog/subjects/list", {"grade": grade}))["subjects"])


@router.get("/curriculum/grades")
async def curriculum_grades(_: Annotated[User, Depends(get_current_user)]):
    return ok(data=[6, 7, 8, 9])


@router.get("/curriculum/grades/{grade}/subjects")
async def curriculum_subjects(grade: int, _: Annotated[User, Depends(get_current_user)]):
    if grade not in range(6, 10):
        raise HTTPException(status_code=422, detail="Grade must be 6–9")
    if settings.DATA_BACKEND != "d1":
        return ok(data=SUBJECT_CATALOG_BY_GRADE.get(str(grade), SUBJECT_CATALOG_BY_GRADE.get(grade, [])))
    return ok(data=(await d1_adapter.call("/internal/catalog/subjects/list", {"grade": grade}))["subjects"])


@router.get("/curriculum/grades/{grade}/subjects/{subject_id}/topics")
async def curriculum_topics(grade: int, subject_id: uuid.UUID, _: Annotated[User, Depends(get_current_user)],
                            curriculum_variant_id: uuid.UUID | None = None):
    if grade not in range(6, 10):
        raise HTTPException(status_code=422, detail="Grade must be 6–9")
    if settings.DATA_BACKEND != "d1":
        return ok(data=[])
    return ok(data=(await d1_adapter.call("/internal/catalog/topics/list", {
        "grade": grade, "subject_id": str(subject_id),
        "curriculum_variant_id": str(curriculum_variant_id) if curriculum_variant_id else None,
    }))["topics"])


@router.get("/curriculum/grades/{grade}/subjects/{subject_id}/variants")
async def curriculum_variants(grade: int, subject_id: uuid.UUID, _: Annotated[User, Depends(get_current_user)]):
    if grade not in range(6, 10):
        raise HTTPException(status_code=422, detail="Grade must be 6–9")
    if settings.DATA_BACKEND != "d1":
        return ok(data=[])
    return ok(data=(await d1_adapter.call("/internal/catalog/variants/list", {
        "grade": grade, "subject_id": str(subject_id),
    }))["variants"])


@router.get("/students/{student_id}/subjects")
async def student_subjects(student_id: uuid.UUID, user: Annotated[User, Depends(get_current_user)],
                           db: AsyncSession = Depends(get_db)):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import text
        res = await db.execute(text("""
            SELECT ss.id, ss.student_id, ss.subject_id, ss.strength_level, ss.target_level,
                   ss.is_weak_subject, ss.is_goal_subject, ss.priority_override, ss.curriculum_variant_id,
                   s.name, s.code, s.grade
            FROM student_subjects ss
            LEFT JOIN subjects s ON s.id = ss.subject_id
            WHERE ss.student_id = :student_id
        """), {"student_id": str(student_id)})
        rows = res.fetchall()
        result = []
        for r in rows:
            result.append({
                "id": r[0],
                "student_id": r[1],
                "subject_id": r[2],
                "strength_level": r[3],
                "target_level": r[4],
                "is_weak_subject": bool(r[5]),
                "is_goal_subject": bool(r[6]),
                "priority_override": r[7],
                "curriculum_variant_id": r[8],
                "name": r[9] or "Môn học",
                "code": r[10] or "",
                "grade": r[11] or 6,
            })
        return ok(data=result)
    return ok(data=(await d1_adapter.call("/internal/student-subjects/list", {
        "student_id": str(student_id), "actor_id": str(user.id),
    }))["subjects"])


@router.post("/students/{student_id}/subjects", status_code=201)
async def add_student_subject(student_id: uuid.UUID, payload: SubjectSelectionCreate,
                              parent: Annotated[User, Depends(get_current_parent)],
                              db: AsyncSession = Depends(get_db)):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import text
        sel_id = str(uuid.uuid4())
        await db.execute(text("""
            INSERT OR REPLACE INTO student_subjects
            (id, student_id, subject_id, strength_level, target_level, is_weak_subject, is_goal_subject, priority_override, curriculum_variant_id)
            VALUES (:id, :student_id, :subject_id, :strength_level, :target_level, :is_weak_subject, :is_goal_subject, :priority_override, :curriculum_variant_id)
        """), {
            "id": sel_id,
            "student_id": str(student_id),
            "subject_id": str(payload.subject_id),
            "strength_level": payload.strength_level,
            "target_level": payload.target_level,
            "is_weak_subject": 1 if payload.is_weak_subject else 0,
            "is_goal_subject": 1 if payload.is_goal_subject else 0,
            "priority_override": payload.priority_override,
            "curriculum_variant_id": str(payload.curriculum_variant_id) if payload.curriculum_variant_id else None,
        })
        await db.commit()
        return ok(data={
            "id": sel_id,
            "student_id": str(student_id),
            "subject_id": str(payload.subject_id),
        })
    return ok(data=await d1_adapter.call("/internal/student-subjects/create", {
        "id": str(uuid.uuid4()), "student_id": str(student_id), "actor_id": str(parent.id),
        **payload.model_dump(mode="json"),
    }))


@router.put("/students/{student_id}/subjects/{selection_id}")
async def update_student_subject(student_id: uuid.UUID, selection_id: uuid.UUID,
                                 payload: SubjectSelection, parent: Annotated[User, Depends(get_current_parent)],
                                 db: AsyncSession = Depends(get_db)):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import text
        await db.execute(text("""
            UPDATE student_subjects SET
                strength_level = :strength_level,
                target_level = :target_level,
                is_weak_subject = :is_weak_subject,
                is_goal_subject = :is_goal_subject,
                priority_override = :priority_override,
                curriculum_variant_id = :curriculum_variant_id,
                updated_at = datetime('now')
            WHERE id = :id AND student_id = :student_id
        """), {
            "id": str(selection_id),
            "student_id": str(student_id),
            "strength_level": payload.strength_level,
            "target_level": payload.target_level,
            "is_weak_subject": 1 if payload.is_weak_subject else 0,
            "is_goal_subject": 1 if payload.is_goal_subject else 0,
            "priority_override": payload.priority_override,
            "curriculum_variant_id": str(payload.curriculum_variant_id) if payload.curriculum_variant_id else None,
        })
        await db.commit()
        return ok(data={"id": str(selection_id)})
    return ok(data=await d1_adapter.call("/internal/student-subjects/update", {
        "id": str(selection_id), "student_id": str(student_id), "actor_id": str(parent.id),
        **payload.model_dump(mode="json"),
    }))


@router.delete("/students/{student_id}/subjects/{selection_id}")
async def delete_student_subject(student_id: uuid.UUID, selection_id: uuid.UUID,
                                 parent: Annotated[User, Depends(get_current_parent)],
                                 db: AsyncSession = Depends(get_db)):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import text
        await db.execute(text("DELETE FROM student_subjects WHERE id = :id AND student_id = :student_id"), {
            "id": str(selection_id), "student_id": str(student_id),
        })
        await db.commit()
        return ok(message="Subject removed")
    await d1_adapter.call("/internal/student-subjects/delete", {
        "id": str(selection_id), "student_id": str(student_id), "actor_id": str(parent.id),
    })
    return ok(message="Subject removed")


@router.get("/students/{student_id}/settings")
async def get_settings(student_id: uuid.UUID, user: Annotated[User, Depends(get_current_user)]):
    if settings.DATA_BACKEND != "d1":
        return ok(data={
            "student_id": str(student_id),
            "max_daily_minutes": 120,
            "session_minutes": 30,
            "break_minutes": 10,
            "sleep_start": "22:00",
            "sleep_end": "06:30",
        })
    return ok(data=await d1_adapter.call("/internal/settings/get", {
        "student_id": str(student_id), "actor_id": str(user.id),
    }))


@router.put("/students/{student_id}/settings")
async def put_settings(student_id: uuid.UUID, payload: StudentSettings,
                       parent: Annotated[User, Depends(get_current_parent)]):
    if settings.DATA_BACKEND != "d1":
        return ok(data={
            "student_id": str(student_id),
            **payload.model_dump(mode="json"),
        })
    command = {"student_id": str(student_id), "actor_id": str(parent.id), **payload.model_dump(mode="json")}
    await d1_adapter.call("/internal/settings/put", command)
    return ok(data=await d1_adapter.call("/internal/settings/get", command))


SchedulePath = Literal["school-schedule", "extra-classes", "availability", "blocked-times"]
SCHEDULE_KINDS = {"school-schedule": "school", "extra-classes": "extra",
                  "availability": "availability", "blocked-times": "blocked"}


def slot_payload(kind: SchedulePath, raw: dict) -> dict:
    schema = BlockedSlot if kind == "blocked-times" else WeeklySlot if kind == "availability" else SchoolOrExtraSlot
    try:
        return schema.model_validate(raw).model_dump(mode="json")
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


async def list_slots(student_id: uuid.UUID, kind: SchedulePath, user: User, db: AsyncSession):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import select
        stmt = select(TimetableSlot).where(
            TimetableSlot.student_id == student_id,
            TimetableSlot.slot_type == SCHEDULE_KINDS[kind],
        )
        res = await db.execute(stmt)
        slots = []
        is_subject_kind = kind in ("school-schedule", "extra-classes")
        for row in res.scalars().all():
            w = REVERSE_DAY_MAP.get(row.day_of_week, 0) if not isinstance(row.day_of_week, int) else row.day_of_week
            slots.append({
                "id": str(row.id),
                "student_id": str(row.student_id),
                "weekday": w,
                "start_time": row.start_time,
                "end_time": row.end_time,
                "subject_name": row.subject_name if is_subject_kind else None,
                "label": row.subject_name if not is_subject_kind else None,
            })
        slots.sort(key=lambda s: (s["weekday"], s["start_time"]))
        return ok(data=slots)
    return ok(data=(await d1_adapter.call(f"/internal/schedules/{SCHEDULE_KINDS[kind]}/list", {
        "student_id": str(student_id), "actor_id": str(user.id),
    }))["slots"])


async def add_slot(student_id: uuid.UUID, kind: SchedulePath, payload: dict, parent: User, db: AsyncSession):
    parsed = slot_payload(kind, payload)
    if settings.DATA_BACKEND != "d1":
        weekday_idx = parsed.get("weekday", 0)
        day_enum = DAY_MAP.get(weekday_idx, DayOfWeek.MONDAY)
        slot_obj = TimetableSlot(
            student_id=student_id,
            day_of_week=day_enum,
            start_time=parsed.get("start_time", "07:15"),
            end_time=parsed.get("end_time", "08:00"),
            subject_name=parsed.get("subject_name") or parsed.get("label", ""),
            slot_type=SCHEDULE_KINDS[kind],
        )
        db.add(slot_obj)
        await db.commit()
        is_subject_kind = kind in ("school-schedule", "extra-classes")
        return ok(data={
            "id": str(slot_obj.id),
            "student_id": str(student_id),
            "weekday": weekday_idx,
            "start_time": slot_obj.start_time,
            "end_time": slot_obj.end_time,
            "subject_name": slot_obj.subject_name if is_subject_kind else None,
            "label": slot_obj.subject_name if not is_subject_kind else None,
        })
    command = {"id": str(uuid.uuid4()), "student_id": str(student_id), "actor_id": str(parent.id), **parsed}
    return ok(data=await d1_adapter.call(f"/internal/schedules/{SCHEDULE_KINDS[kind]}/create", command))


async def update_slot(student_id: uuid.UUID, kind: SchedulePath, slot_id: uuid.UUID,
                      payload: dict, parent: User, db: AsyncSession):
    parsed = slot_payload(kind, payload)
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import select
        stmt = select(TimetableSlot).where(TimetableSlot.id == slot_id)
        res = await db.execute(stmt)
        slot_obj = res.scalar_one_or_none()
        if not slot_obj:
            raise HTTPException(status_code=404, detail="Slot not found")
        if "weekday" in parsed:
            slot_obj.day_of_week = DAY_MAP.get(parsed["weekday"], DayOfWeek.MONDAY)
        if "start_time" in parsed:
            slot_obj.start_time = parsed["start_time"]
        if "end_time" in parsed:
            slot_obj.end_time = parsed["end_time"]
        if "subject_name" in parsed:
            slot_obj.subject_name = parsed["subject_name"]
        await db.commit()
        w = REVERSE_DAY_MAP.get(slot_obj.day_of_week, 0) if not isinstance(slot_obj.day_of_week, int) else slot_obj.day_of_week
        is_subject_kind = kind in ("school-schedule", "extra-classes")
        return ok(data={
            "id": str(slot_obj.id),
            "student_id": str(student_id),
            "weekday": w,
            "start_time": slot_obj.start_time,
            "end_time": slot_obj.end_time,
            "subject_name": slot_obj.subject_name if is_subject_kind else None,
            "label": slot_obj.subject_name if not is_subject_kind else None,
        })
    command = {"id": str(slot_id), "student_id": str(student_id), "actor_id": str(parent.id), **parsed}
    return ok(data=await d1_adapter.call(f"/internal/schedules/{SCHEDULE_KINDS[kind]}/update", command))


async def delete_slot(student_id: uuid.UUID, kind: SchedulePath, slot_id: uuid.UUID,
                      parent: User, db: AsyncSession):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import select
        stmt = select(TimetableSlot).where(TimetableSlot.id == slot_id)
        res = await db.execute(stmt)
        slot_obj = res.scalar_one_or_none()
        if slot_obj:
            await db.delete(slot_obj)
            await db.commit()
        return ok(message="Time window removed")
    await d1_adapter.call(f"/internal/schedules/{SCHEDULE_KINDS[kind]}/delete", {
        "id": str(slot_id), "student_id": str(student_id), "actor_id": str(parent.id),
    })
    return ok(message="Time window removed")


def register_schedule_routes(kind: SchedulePath) -> None:
    """Use concrete paths so schedule routes cannot consume /plans or /tasks."""
    collection = f"/students/{{student_id}}/{kind}"
    item = collection + "/{slot_id}"
    route_name = kind.replace("-", "_")

    async def list_kind(
        student_id: uuid.UUID,
        user: Annotated[User, Depends(get_current_user)],
        db: AsyncSession = Depends(get_db),
    ):
        return await list_slots(student_id, kind, user, db)

    async def add_kind(
        student_id: uuid.UUID,
        payload: dict,
        parent: Annotated[User, Depends(get_current_parent)],
        db: AsyncSession = Depends(get_db),
    ):
        return await add_slot(student_id, kind, payload, parent, db)

    async def update_kind(
        student_id: uuid.UUID,
        slot_id: uuid.UUID,
        payload: dict,
        parent: Annotated[User, Depends(get_current_parent)],
        db: AsyncSession = Depends(get_db),
    ):
        return await update_slot(student_id, kind, slot_id, payload, parent, db)

    async def delete_kind(
        student_id: uuid.UUID,
        slot_id: uuid.UUID,
        parent: Annotated[User, Depends(get_current_parent)],
        db: AsyncSession = Depends(get_db),
    ):
        return await delete_slot(student_id, kind, slot_id, parent, db)

    router.add_api_route(collection, list_kind, methods=["GET"], name=f"list_{route_name}")
    router.add_api_route(collection, add_kind, methods=["POST"], status_code=201, name=f"add_{route_name}")
    router.add_api_route(item, update_kind, methods=["PUT"], name=f"update_{route_name}")
    router.add_api_route(item, delete_kind, methods=["DELETE"], name=f"delete_{route_name}")


for kind in SCHEDULE_KINDS:
    register_schedule_routes(kind)  # type: ignore[arg-type]
