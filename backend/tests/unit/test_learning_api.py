"""Authorization, bounded inputs and grounded Tutor behavior."""

import uuid
from types import SimpleNamespace

import pytest
from httpx import ASGITransport, AsyncClient
from pydantic import ValidationError

from app.api.deps import get_current_student, get_current_user
from app.core.config import settings
from app.main import app
from app.schemas.learning import LearningResponse, TutorRequest
from app.services.learning.tutor import sanitized_message, tutor_reply


def test_learning_response_rejects_unbounded_or_nonfinite_payload():
    values = {"event_id": uuid.uuid4(), "question_id": uuid.uuid4()}
    with pytest.raises(ValidationError):
        LearningResponse(**values, response="x" * 4001)
    with pytest.raises(ValidationError):
        LearningResponse(**values, response=float("nan"))


def test_tutor_scrubs_identifiers():
    assert "child@example.com" not in sanitized_message("Gửi cho child@example.com, 0901234567")
    assert "0901234567" not in sanitized_message("Gửi cho child@example.com, 0901234567")


@pytest.mark.asyncio
async def test_learning_commands_use_authenticated_actor_and_d1_preview(monkeypatch):
    user_id = uuid.uuid4()
    app.dependency_overrides[get_current_student] = lambda: SimpleNamespace(id=user_id)
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=user_id)
    monkeypatch.setattr(settings, "DATA_BACKEND", "d1")
    monkeypatch.setattr(settings, "LEARNING_ENGINE_ENABLED", True)
    seen = []
    async def command(path, actor_id, **payload):
        seen.append((path, actor_id, payload))
        return {"attempt": {"id": "synthetic"}}
    monkeypatch.setattr("app.api.v1.learning.learning_command", command)
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            task = uuid.uuid4()
            event = str(uuid.uuid4())
            response = await client.post(f"/api/v1/study-tasks/{task}/attempts", json={"event_id": event})
            assert response.status_code == 200
            assert seen == [("start", str(user_id), {"task_id": str(task), "event_id": event, "retry": False})]
            spoof = await client.post(f"/api/v1/study-tasks/{task}/attempts", json={"event_id": event, "actor_id": str(uuid.uuid4())})
            assert spoof.status_code == 422
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_report_invalid_range_does_not_touch_database(monkeypatch):
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=uuid.uuid4())
    monkeypatch.setattr(settings, "DATA_BACKEND", "d1")
    monkeypatch.setattr(settings, "LEARNING_ENGINE_ENABLED", True)
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get(f"/api/v1/students/{uuid.uuid4()}/learning-report?from=2030-01-01&to=2030-12-01")
            assert response.status_code == 422
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_tutor_fallback_never_calls_provider_when_misconfigured(monkeypatch):
    calls = []
    async def command(name, actor_id, **payload):
        calls.append(name)
        return {"unit": {"title": "Phân số", "blocks": [{"type": "explanation", "body": "Cùng mẫu: cộng các tử số và giữ mẫu số."}]}}
    monkeypatch.setattr("app.services.learning.tutor.learning_command", command)
    monkeypatch.setattr("app.services.learning.tutor.gemini_client.configured", lambda: False)
    result = await tutor_reply("attempt", "student", TutorRequest(event_id=uuid.uuid4(), action="explain"))
    assert result["source"] == "fallback"
    assert calls == ["tutor-context", "tutor-fallback-audit"]


@pytest.mark.asyncio
async def test_tutor_locks_assessment_even_with_configured_provider(monkeypatch):
    async def command(name, actor_id, **payload):
        assert name in {"tutor-context", "tutor-fallback-audit"}
        return {"assessment_locked": True}
    monkeypatch.setattr("app.services.learning.tutor.learning_command", command)
    monkeypatch.setattr("app.services.learning.tutor.gemini_client.configured", lambda: True)
    result = await tutor_reply("attempt", "student", TutorRequest(event_id=uuid.uuid4(), action="hint"))
    assert result["reason"] == "assessment_locked"


@pytest.mark.asyncio
async def test_tutor_malformed_provider_output_falls_back_and_keeps_audit(monkeypatch):
    calls = []
    async def command(name, actor_id, **payload):
        calls.append((name, payload))
        if name == "tutor-context":
            return {"unit": {"title": "Phân số", "blocks": []}}
        if name == "tutor-reserve":
            return {"allowed": True, "remaining": 2}
        return {}
    async def malformed(*args, **kwargs):
        return {"text": "x", "secret": "bad"}
    monkeypatch.setattr("app.services.learning.tutor.learning_command", command)
    monkeypatch.setattr("app.services.learning.tutor.gemini_client.configured", lambda: True)
    monkeypatch.setattr("app.services.learning.tutor.gemini_client.generate_json", malformed)
    monkeypatch.setattr("app.services.learning.tutor._retry_after", 0)
    monkeypatch.setattr(settings, "LEARNING_TUTOR_ENABLED", True)
    result = await tutor_reply("attempt", "student", TutorRequest(event_id=uuid.uuid4(), action="example"))
    assert result["source"] == "fallback" and result["remaining"] == 2
    assert calls[-1][0] == "tutor-save" and calls[-1][1]["status"] == "fallback"


@pytest.mark.asyncio
@pytest.mark.parametrize("status_code", [400, 404, 429, 500, 503])
async def test_provider_errors_leave_learning_available_and_audited(monkeypatch, status_code):
    import httpx

    calls = []
    async def command(name, actor_id, **payload):
        calls.append((name, payload))
        if name == "tutor-context":
            return {"unit": {"title": "Phân số", "blocks": [{"type": "explanation", "body": "Cộng tử số khi hai phân số cùng mẫu."}]}}
        if name == "tutor-reserve":
            return {"allowed": True, "remaining": 2}
        return {}
    async def failure(*args, **kwargs):
        request = httpx.Request("POST", "https://provider.example.invalid/generate")
        raise httpx.HTTPStatusError("Provider failed", request=request,
                                   response=httpx.Response(status_code, request=request))
    monkeypatch.setattr("app.services.learning.tutor.learning_command", command)
    monkeypatch.setattr("app.services.learning.tutor.gemini_client.configured", lambda: True)
    monkeypatch.setattr("app.services.learning.tutor.gemini_client.generate_json", failure)
    monkeypatch.setattr("app.services.learning.tutor._retry_after", 0)
    monkeypatch.setattr("app.services.learning.tutor._failures", 0)
    monkeypatch.setattr(settings, "LEARNING_TUTOR_ENABLED", True)
    reply = await tutor_reply("attempt", "student", TutorRequest(event_id=uuid.uuid4(), action="explain"))
    assert reply["source"] == "fallback" and "Cộng tử số" in reply["text"]
    assert [name for name, _ in calls] == ["tutor-context", "tutor-reserve", "tutor-save"]
    assert calls[-1][1]["status"] == "fallback"
