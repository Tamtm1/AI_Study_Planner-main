"""Preview and generation share the same catalog, constraints and dry-run allocator."""
from copy import deepcopy
from datetime import date
from uuid import uuid4

import pytest

from app.core.config import settings
from app.services.planner.generation import prepare_week
from app.services.planner.preview_service import weekly_preview


def fixture():
    subjects = [{"subject_id": str(uuid4()), "name": code, "code": code,
                 "is_goal_subject": False, "is_weak_subject": False, "strength_level": None,
                 "target_level": None, "priority_override": None} for code in ("MATH", "SCIENCE", "FOREIGN_LANGUAGE_1")]
    topics = [{"id": str(uuid4()), "subject_id": s["subject_id"], "title": s["name"], "mastery": None,
               "next_review_at": None, "learning_objective": "Synthetic learning objective", "estimated_minutes": 20,
               "order_index": 1} for s in subjects]
    units = [{"id": str(uuid4()), "topic_id": t["id"], "version_id": str(uuid4()), "code": f"U{i}",
              "content_hash": "test", "title": t["title"], "estimated_minutes": 20, "mastery": None,
              "mastery_status": "not_assessed", "prerequisites": [], "objectives": [{"key": "apply", "text": "Apply"}]} for i, t in enumerate(topics)]
    snapshot = {"student": {"timezone": "UTC", "grade": 6}, "subjects": subjects, "topics": topics,
                "goals": [{"subject_id": None, "weekly_hours_target": 1, "target_date": None}],
                "settings": {"max_daily_sessions": 3}, "availability": [{"weekday": 0, "start_time": "18:00", "end_time": "19:30"}],
                "school": [], "extra": [], "blocked": [], "fixed_tasks": [], "input_revision": 7}
    return snapshot, units


@pytest.mark.asyncio
@pytest.mark.parametrize("cap,expected", [(3, 60), (1, 20)])
async def test_preview_matches_generation_with_variable_units_and_session_caps(monkeypatch, cap, expected):
    snapshot, units = fixture()
    snapshot["settings"]["max_daily_sessions"] = cap
    seen = []

    async def command(path, payload):
        seen.append(path)
        return deepcopy(snapshot) if path.endswith("inputs") else {"units": deepcopy(units)}

    monkeypatch.setattr(settings, "LEARNING_ENGINE_ENABLED", True)
    monkeypatch.setattr("app.core.d1_adapter.d1_adapter.call", command)
    preview = await weekly_preview("student", "parent", date(2030, 1, 7))
    generated = await prepare_week(snapshot, "student", "parent", date(2030, 1, 7))
    assert preview["total_minutes"] == expected
    assert preview["theoretical_minutes"] == 90
    assert preview["total_slots"] == len(generated["generated"])
    assert [(s["start"], s["end"]) for day in preview["days"] for s in day["slots"]] == [(t["start"], t["end"]) for t in generated["generated"]]
    assert set(seen) == {"/internal/planner/inputs", "/internal/learning/catalog"}


@pytest.mark.asyncio
async def test_preview_counts_only_unlocked_published_catalog_and_never_calls_ai(monkeypatch):
    snapshot, units = fixture()
    units[1]["prerequisites"] = [units[0]["code"]]
    units[2]["prerequisites"] = [units[0]["code"]]

    async def command(path, payload):
        assert path in {"/internal/planner/inputs", "/internal/learning/catalog"}
        return deepcopy(snapshot) if path.endswith("inputs") else {"units": deepcopy(units)}

    monkeypatch.setattr(settings, "LEARNING_ENGINE_ENABLED", True)
    monkeypatch.setattr("app.core.d1_adapter.d1_adapter.call", command)
    preview = await weekly_preview("student", "parent", date(2030, 1, 7))
    assert preview["total_minutes"] == 20
    units[0].update(mastery=90, mastery_status="needs_review", objective_scores=[{"key": "apply", "mastery": 90}])
    assert (await weekly_preview("student", "parent", date(2030, 1, 7)))["total_minutes"] == 0
    units[0].update(mastery_status="provisional", evidence_source="parent-rubric-v1")
    assert (await weekly_preview("student", "parent", date(2030, 1, 7)))["total_minutes"] == 40
