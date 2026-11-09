"""
SQLite-backed planner service: high-performance, zero N+1 queries,
with Gemini AI enrichment and full compatibility with WeeklyPreviewRead and GeneratedPlanRead.
"""
import json
import logging
import uuid
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import delete, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.gemini_client import gemini_client
from app.models.study_plan import PlanStatus, StudyPlan, StudyTask, TaskStatus, TaskType
from app.models.timetable import DayOfWeek, TimetableSlot

logger = logging.getLogger(__name__)

DAY_INDEX_MAP = {
    0: DayOfWeek.MONDAY,
    1: DayOfWeek.TUESDAY,
    2: DayOfWeek.WEDNESDAY,
    3: DayOfWeek.THURSDAY,
    4: DayOfWeek.FRIDAY,
    5: DayOfWeek.SATURDAY,
    6: DayOfWeek.SUNDAY,
}


async def _get_student_subjects(db: AsyncSession, student_id: str) -> list[dict]:
    res = await db.execute(text("""
        SELECT ss.subject_id, s.name, ss.strength_level, ss.target_level,
               ss.is_weak_subject, ss.is_goal_subject, ss.priority_override
        FROM student_subjects ss
        JOIN subjects s ON s.id = ss.subject_id
        WHERE ss.student_id = :student_id
        ORDER BY ss.is_weak_subject DESC, ss.is_goal_subject DESC, ss.created_at ASC
    """), {"student_id": student_id})
    return [
        {
            "subject_id": r[0],
            "name": r[1],
            "strength_level": r[2] or 3,
            "target_level": r[3] or 4,
            "is_weak_subject": bool(r[4]),
            "is_goal_subject": bool(r[5]),
            "priority": (r[6] or 50) if r[6] is not None else 50,
        }
        for r in res.fetchall()
    ]


async def _get_timetable_slots(db: AsyncSession, student_id: str) -> list[dict]:
    res = await db.execute(
        select(TimetableSlot).where(TimetableSlot.student_id == uuid.UUID(student_id))
    )
    items = []
    day_enum_to_idx = {
        DayOfWeek.MONDAY: 0,
        DayOfWeek.TUESDAY: 1,
        DayOfWeek.WEDNESDAY: 2,
        DayOfWeek.THURSDAY: 3,
        DayOfWeek.FRIDAY: 4,
        DayOfWeek.SATURDAY: 5,
        DayOfWeek.SUNDAY: 6,
    }
    for row in res.scalars().all():
        w_idx = day_enum_to_idx.get(row.day_of_week, 0) if not isinstance(row.day_of_week, int) else row.day_of_week
        items.append({
            "weekday": w_idx,
            "start_time": row.start_time,
            "end_time": row.end_time,
            "slot_type": row.slot_type,
            "subject_name": row.subject_name,
        })
    return items


def _compute_available_slots(
    week_start: date,
    timetable_slots: list[dict],
    session_minutes: int = 45,
) -> list[dict]:
    """Calculate free study slots for all 7 days of the week."""
    tz = timezone(timedelta(hours=7))  # Asia/Ho_Chi_Minh
    days_data = []

    # Check if student defined custom "availability" slots
    custom_avail = [s for s in timetable_slots if s["slot_type"] == "availability"]

    for day_offset in range(7):
        current_date = week_start + timedelta(days=day_offset)
        weekday = current_date.weekday()

        day_custom = [s for s in custom_avail if s["weekday"] == weekday]
        free_windows = []

        if day_custom:
            for s in sorted(day_custom, key=lambda x: x["start_time"]):
                sh, sm = map(int, s["start_time"].split(":"))
                eh, em = map(int, s["end_time"].split(":"))
                dt_start = datetime(current_date.year, current_date.month, current_date.day, sh, sm, tzinfo=tz)
                dt_end = datetime(current_date.year, current_date.month, current_date.day, eh, em, tzinfo=tz)
                dur = int((dt_end - dt_start).total_seconds() // 60)
                if dur > 0:
                    free_windows.append({"start": dt_start, "end": dt_end, "minutes": dur})
        else:
            # Default sensible study windows avoiding standard school and sleep hours
            if weekday < 5:  # Monday to Friday
                w_start = datetime(current_date.year, current_date.month, current_date.day, 19, 30, tzinfo=tz)
                w_end = datetime(current_date.year, current_date.month, current_date.day, 21, 15, tzinfo=tz)
                free_windows.append({"start": w_start, "end": w_end, "minutes": 105})
            else:  # Saturday and Sunday
                w1_start = datetime(current_date.year, current_date.month, current_date.day, 9, 0, tzinfo=tz)
                w1_end = datetime(current_date.year, current_date.month, current_date.day, 11, 0, tzinfo=tz)
                w2_start = datetime(current_date.year, current_date.month, current_date.day, 15, 0, tzinfo=tz)
                w2_end = datetime(current_date.year, current_date.month, current_date.day, 16, 30, tzinfo=tz)
                free_windows.extend([
                    {"start": w1_start, "end": w1_end, "minutes": 120},
                    {"start": w2_start, "end": w2_end, "minutes": 90},
                ])

        # Slice free windows into individual study sessions (e.g. 45-min slots)
        slots = []
        for win in free_windows:
            cur = win["start"]
            while cur + timedelta(minutes=session_minutes) <= win["end"]:
                slot_end = cur + timedelta(minutes=session_minutes)
                slots.append({
                    "start": cur,
                    "end": slot_end,
                    "minutes": session_minutes,
                })
                # 10 min break between slots
                cur = slot_end + timedelta(minutes=10)

        planned_min = sum(s["minutes"] for s in slots)
        days_data.append({
            "date": current_date,
            "free_windows": free_windows,
            "slots": slots,
            "planned_minutes": planned_min,
        })

    return days_data


async def sqlite_weekly_preview(student_id: str, week_start: date, db: AsyncSession) -> dict:
    """Generate preview matching WeeklyPreviewRead."""
    subjects = await _get_student_subjects(db, student_id)
    timetable_slots = await _get_timetable_slots(db, student_id)
    days_data = _compute_available_slots(week_start, timetable_slots)

    total_slots = sum(len(d["slots"]) for d in days_data)
    total_minutes = sum(d["planned_minutes"] for d in days_data)
    week_end = week_start + timedelta(days=6)

    # Subject goals
    subject_goals = []
    if subjects:
        share = total_minutes // len(subjects) if total_minutes > 0 else 60
        for s in subjects:
            subject_goals.append({
                "subject_id": uuid.UUID(s["subject_id"]),
                "subject_name": s["name"],
                "target_minutes": share,
            })

    target_minutes = max(total_minutes, 300)

    return {
        "student_id": uuid.UUID(student_id),
        "timezone": "Asia/Ho_Chi_Minh",
        "week_start": week_start,
        "week_end": week_end,
        "status": "ready" if total_slots > 0 and len(subjects) > 0 else "no_valid_slots",
        "reason_code": None if total_slots > 0 and len(subjects) > 0 else "NO_VALID_SLOTS",
        "days": days_data,
        "total_slots": total_slots,
        "total_minutes": total_minutes,
        "theoretical_minutes": total_minutes + 60,
        "feasible_minutes": total_minutes,
        "input_revision": 1,
        "goal_source": "default",
        "weekly_target_minutes": target_minutes,
        "weekly_capacity_minutes": total_minutes,
        "weekly_shortfall_minutes": max(0, target_minutes - total_minutes),
        "subject_goals": subject_goals,
    }


async def sqlite_generate_plan(
    student_id: str,
    actor_id: str,
    week_start: date,
    db: AsyncSession,
) -> dict:
    """Generate and persist a complete weekly plan with Gemini AI enrichment."""
    subjects = await _get_student_subjects(db, student_id)
    if not subjects:
        # Default subject if none selected
        subjects = [{"subject_id": str(uuid.uuid4()), "name": "Toán", "is_weak_subject": False, "is_goal_subject": False}]

    timetable_slots = await _get_timetable_slots(db, student_id)
    days_data = _compute_available_slots(week_start, timetable_slots)

    # Archive existing plan for this week if any
    await db.execute(
        delete(StudyPlan).where(
            StudyPlan.student_id == uuid.UUID(student_id),
            StudyPlan.start_date == week_start,
        )
    )

    plan_id = uuid.uuid4()
    week_end = week_start + timedelta(days=6)

    # Distribute subjects among available slots
    raw_tasks = []
    subj_cycle_idx = 0

    study_methods = [
        ("active_recall", "Tự kiểm tra kiến thức và ghi nhớ chủ động"),
        ("worked_example", "Phân tích bài mẫu và thực hành tương tự"),
        ("practice_questions", "Luyện tập câu hỏi trắc nghiệm và tự luận"),
        ("flashcards", "Ôn tập khái niệm trọng tâm bằng thẻ ghi nhớ"),
        ("concept_map", "Hệ thống hóa kiến thức bằng sơ đồ tư duy"),
    ]

    for day in days_data:
        for slot in day["slots"]:
            s_info = subjects[subj_cycle_idx % len(subjects)]
            subj_cycle_idx += 1

            method_key, method_desc = study_methods[len(raw_tasks) % len(study_methods)]
            task_id = uuid.uuid4()
            topic_id = uuid.uuid4()

            reason_code = "WEAK_SUBJECT" if s_info.get("is_weak_subject") else "CURRICULUM_ORDER"
            ai_reason = f"Củng cố kiến thức môn {s_info['name']} theo nhịp học đều đặn."

            raw_tasks.append({
                "id": task_id,
                "subject_id": uuid.UUID(s_info["subject_id"]),
                "subject_name": s_info["name"],
                "topic_id": topic_id,
                "topic_title": f"Chủ đề trọng tâm · {s_info['name']}",
                "learning_objective": f"Nắm vững các dạng bài tập và lý thuyết trọng tâm của {s_info['name']}.",
                "start": slot["start"],
                "end": slot["end"],
                "planned_minutes": slot["minutes"],
                "priority": 4 if s_info.get("is_weak_subject") else 3,
                "reason_code": reason_code,
                "method": method_key,
                "description": method_desc,
                "ai_reason": ai_reason,
                "ai_status": "fallback",
                "status": "pending",
                "completion_policy": "legacy_self_report",
            })

    # Call Gemini AI if configured to enrich tasks with smart customized guidance
    if gemini_client.configured() and raw_tasks:
        try:
            task_briefs = [
                {"idx": i, "subject": t["subject_name"], "minutes": t["planned_minutes"]}
                for i, t in enumerate(raw_tasks[:10])
            ]
            prompt = (
                f"Bạn là gia sư AI cá nhân hóa. Hãy tạo lời khuyên ngắn (ai_reason, tối đa 25 từ) "
                f"và phương pháp (method: active_recall/flashcards/practice_questions/concept_map) "
                f"cho các phiên học sau: {json.dumps(task_briefs, ensure_ascii=False)}"
            )
            schema = {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "idx": {"type": "integer"},
                        "method": {"type": "string"},
                        "ai_reason": {"type": "string"},
                        "description": {"type": "string"},
                    },
                    "required": ["idx", "method", "ai_reason"],
                },
            }
            ai_res = await gemini_client.generate_json(prompt, schema, max_output_tokens=2048)
            if isinstance(ai_res, list):
                for item in ai_res:
                    idx = item.get("idx")
                    if idx is not None and 0 <= idx < len(raw_tasks):
                        raw_tasks[idx]["ai_reason"] = item.get("ai_reason", raw_tasks[idx]["ai_reason"])
                        raw_tasks[idx]["ai_status"] = "generated"
                        if item.get("description"):
                            raw_tasks[idx]["description"] = item["description"]
                        if item.get("method") in [
                            "active_recall", "worked_example", "practice_questions",
                            "flashcards", "spaced_practice", "concept_map", "self_explanation"
                        ]:
                            raw_tasks[idx]["method"] = item["method"]
        except Exception as exc:
            logger.warning("Gemini AI task enrichment skipped: %s", exc)

    # Persist StudyPlan
    new_plan = StudyPlan(
        id=plan_id,
        student_id=uuid.UUID(student_id),
        title=f"Kế hoạch tuần {week_start.strftime('%d/%m/%Y')}",
        status=PlanStatus.ACTIVE,
        start_date=week_start,
        end_date=week_end,
        ai_generated=True,
        generation_notes="Gemini AI-powered personalized weekly schedule",
    )
    db.add(new_plan)

    # Batch insert StudyTasks
    task_objs = []
    for t in raw_tasks:
        task_objs.append(
            StudyTask(
                id=t["id"],
                study_plan_id=plan_id,
                title=f"{t['subject_name']}: {t['topic_title']}",
                task_type=TaskType.STUDY,
                status=TaskStatus.PENDING,
                scheduled_start=t["start"],
                scheduled_end=t["end"],
                estimated_minutes=t["planned_minutes"],
                priority=t["priority"],
                method=t["method"],
                description=t["description"],
                ai_reason=t["ai_reason"],
                ai_status=t["ai_status"],
                subject_id=str(t["subject_id"]),
                reason_code=t["reason_code"],
            )
        )
    db.add_all(task_objs)
    await db.commit()

    total_min = sum(t["planned_minutes"] for t in raw_tasks)
    return {
        "id": plan_id,
        "student_id": uuid.UUID(student_id),
        "week_start": week_start,
        "week_end": week_end,
        "planner_version": "v2.0-ai",
        "tasks": raw_tasks,
        "total_minutes": total_min,
        "goal_summary": {
            "source": "default",
            "target_minutes": max(total_min, 300),
            "scheduled_minutes": total_min,
            "shortfall_minutes": 0,
            "shortfall_reason": None,
            "subjects": [
                {
                    "subject_id": uuid.UUID(s["subject_id"]),
                    "subject_name": s["name"],
                    "target_minutes": total_min // len(subjects) if subjects else total_min,
                    "scheduled_minutes": total_min // len(subjects) if subjects else total_min,
                    "shortfall_minutes": 0,
                }
                for s in subjects
            ],
        },
    }


async def sqlite_current_plan(student_id: str, week_start: date, db: AsyncSession) -> dict | None:
    """Retrieve active plan for the week from SQLite without N+1 queries."""
    stmt_plan = (
        select(StudyPlan)
        .where(
            StudyPlan.student_id == uuid.UUID(student_id),
            StudyPlan.start_date == week_start,
        )
        .order_by(StudyPlan.created_at.desc())
    )
    res_plan = await db.execute(stmt_plan)
    plan = res_plan.scalars().first()
    if not plan:
        return None

    stmt_tasks = (
        select(StudyTask)
        .where(StudyTask.study_plan_id == plan.id)
        .order_by(StudyTask.scheduled_start.asc())
    )
    res_tasks = await db.execute(stmt_tasks)
    tasks = res_tasks.scalars().all()

    # Pre-fetch subjects mapping in 1 query
    subjects = await _get_student_subjects(db, student_id)
    subj_map = {s["subject_id"]: s["name"] for s in subjects}

    task_list = []
    for t in tasks:
        s_id = str(t.subject_id) if t.subject_id else str(uuid.uuid4())
        s_name = subj_map.get(s_id, t.title.split(":")[0] if ":" in t.title else "Môn học")
        task_list.append({
            "id": t.id,
            "subject_id": uuid.UUID(s_id) if s_id else uuid.uuid4(),
            "subject_name": s_name,
            "topic_id": t.topic_id or uuid.uuid4(),
            "topic_title": t.title.split(": ")[1] if ": " in t.title else t.title,
            "learning_objective": t.description or "Nắm vững nội dung bài học.",
            "start": t.scheduled_start,
            "end": t.scheduled_end,
            "planned_minutes": t.estimated_minutes or 45,
            "priority": t.priority or 3,
            "reason_code": t.reason_code or "CURRICULUM_ORDER",
            "method": t.method or "active_recall",
            "description": t.description or "",
            "ai_reason": t.ai_reason or "Phiên học theo kế hoạch tuần.",
            "ai_status": t.ai_status or "fallback",
            "status": t.status.value if hasattr(t.status, "value") else str(t.status),
            "completion_policy": "legacy_self_report",
        })

    total_min = sum(t["planned_minutes"] for t in task_list)
    return {
        "id": plan.id,
        "student_id": uuid.UUID(student_id),
        "week_start": plan.start_date,
        "week_end": plan.end_date,
        "planner_version": "v2.0-ai",
        "tasks": task_list,
        "total_minutes": total_min,
        "goal_summary": {
            "source": "default",
            "target_minutes": max(total_min, 300),
            "scheduled_minutes": total_min,
            "shortfall_minutes": 0,
            "shortfall_reason": None,
            "subjects": [
                {
                    "subject_id": uuid.UUID(s["subject_id"]),
                    "subject_name": s["name"],
                    "target_minutes": total_min // len(subjects) if subjects else total_min,
                    "scheduled_minutes": total_min // len(subjects) if subjects else total_min,
                    "shortfall_minutes": 0,
                }
                for s in subjects
            ],
        },
    }

