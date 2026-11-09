"""Gemini may supply guidance, but never alter the allocated task set."""

import json
import uuid

import pytest
from google.genai.errors import ClientError

from app.services.planner import enrichment


def task(task_id: str):
    return {
        "id": task_id, "subject_name": "Toán", "topic_title": "Phân số",
        "learning_objective": "Tính phân số", "planned_minutes": 30,
        "start": "2026-09-28T20:00:00+07:00", "end": "2026-09-28T20:30:00+07:00",
        "reason_code": "REVIEW_DUE",
    }


@pytest.mark.asyncio
async def test_unconfigured_gemini_uses_reason_specific_fallback(monkeypatch):
    monkeypatch.setattr(enrichment.gemini_client, "configured", lambda: False)
    original = task(str(uuid.uuid4()))
    result = await enrichment.enrich_tasks([original])
    assert result[0]["method"] == "spaced_practice"
    assert result[0]["ai_status"] == "fallback"
    assert {key: result[0][key] for key in original} == original


@pytest.mark.asyncio
async def test_quota_denied_does_not_call_gemini(monkeypatch):
    monkeypatch.setattr(enrichment.gemini_client, "configured", lambda: True)

    async def forbidden_call(*_args):
        raise AssertionError("Gemini must not run after quota denial")

    monkeypatch.setattr(enrichment.gemini_client, "generate_json", forbidden_call)
    original = task(str(uuid.uuid4()))
    result = await enrichment.enrich_tasks([original], allow_gemini=False)
    assert result[0]["ai_status"] == "fallback"
    assert {key: result[0][key] for key in original} == original


@pytest.mark.asyncio
async def test_valid_gemini_guidance_preserves_schedule_and_input_order(monkeypatch):
    monkeypatch.setattr(enrichment.gemini_client, "configured", lambda: True)
    tasks = [task(str(uuid.uuid4())), task(str(uuid.uuid4()))]

    async def generate_json(_prompt, _schema):
        return {"tasks": [{"task_id": item["id"], "method": "active_recall",
                           "description": "Tự giải thích từng bước giải một bài ngắn.",
                           "reason": "Cần ôn lại kiến thức."} for item in reversed(tasks)]}

    monkeypatch.setattr(enrichment.gemini_client, "generate_json", generate_json)
    result = await enrichment.enrich_tasks(tasks)
    assert [item["id"] for item in result] == [item["id"] for item in tasks]
    assert all(item["ai_status"] == "generated" for item in result)
    assert all({key: item[key] for key in original} == original
               for item, original in zip(result, tasks))


@pytest.mark.asyncio
@pytest.mark.parametrize("bad_result", [
    {"tasks": []},
    {"tasks": [{"task_id": str(uuid.uuid4()), "method": "active_recall",
                "description": "Tự kiểm tra một bài tập thật ngắn.", "reason": "Đến lúc ôn tập."}]},
    {"tasks": [{"task_id": "PLACEHOLDER", "method": "active_recall",
                "description": "Tự kiểm tra một bài tập thật ngắn.", "reason": "Đến lúc ôn tập.",
                "scheduled_start": "2099-01-01T00:00:00Z"}]},
])
async def test_invalid_gemini_output_falls_back(monkeypatch, bad_result):
    monkeypatch.setattr(enrichment.gemini_client, "configured", lambda: True)
    original = task(str(uuid.uuid4()))

    async def generate_json(_prompt, _schema):
        return {"tasks": [{**item, "task_id": original["id"] if item["task_id"] == "PLACEHOLDER" else item["task_id"]}
                          for item in bad_result["tasks"]]}

    monkeypatch.setattr(enrichment.gemini_client, "generate_json", generate_json)
    result = await enrichment.enrich_tasks([original])
    assert result[0]["ai_status"] == "fallback"
    assert result[0]["start"] == original["start"]


@pytest.mark.asyncio
@pytest.mark.parametrize("failure", [
    TimeoutError(),
    ClientError(400, {"status": "INVALID_ARGUMENT"}),
    ClientError(404, {"status": "NOT_FOUND"}),
    ClientError(429, {"status": "RESOURCE_EXHAUSTED"}),
])
async def test_gemini_failure_keeps_original_task_and_uses_fallback(monkeypatch, failure):
    monkeypatch.setattr(enrichment.gemini_client, "configured", lambda: True)
    original = task(str(uuid.uuid4()))

    async def generate_json(_prompt, _schema):
        raise failure

    monkeypatch.setattr(enrichment.gemini_client, "generate_json", generate_json)
    result = await enrichment.enrich_tasks([original])
    assert result[0]["ai_status"] == "fallback"
    assert {key: result[0][key] for key in original} == original


@pytest.mark.asyncio
async def test_gemini_receives_learning_context_without_identity_or_unbounded_feedback(monkeypatch):
    monkeypatch.setattr(enrichment.gemini_client, "configured", lambda: True)
    original = {**task(str(uuid.uuid4())), "learner_context": {"grade": 6, "current_level": 2,
        "target_level": 4, "estimated_mastery": 30, "last_confidence": 2, "last_difficulty": 4},
        "full_name": "Do not send identity", "feedback_note": "Do not send free text"}

    async def generate(prompt, schema):
        value = json.loads(prompt.split("INPUT:\n")[1])[0]
        assert value["learner_context"] == original["learner_context"]
        assert "Do not send" not in prompt and original["start"] not in prompt
        return {"tasks": [{"task_id": original["id"], "method": "worked_example",
                           "description": "Tự làm lại một ví dụ mẫu từng bước.", "reason": "Ôn chủ đề này."}]}

    monkeypatch.setattr(enrichment.gemini_client, "generate_json", generate)
    assert (await enrichment.enrich_tasks([original]))[0]["ai_status"] == "generated"
