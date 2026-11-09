"""FastAPI → actual Worker commands → SQLite D1 transactions through a stdio test transport.

This exercises real ownership/auth/scoring code without needing listening sockets.
Wrangler HTTP and browser acceptance remain separate gates.
"""

import asyncio
import csv
import hashlib
import json
import uuid
from pathlib import Path

import pytest
from fastapi import HTTPException
from httpx import ASGITransport, AsyncClient

from app.core.config import settings
from app.main import app

ROOT = Path(__file__).resolve().parents[3]


@pytest.mark.asyncio
async def test_parent_plan_student_evidence_report_and_replay(monkeypatch):
    bridge = await asyncio.create_subprocess_exec("node", str(ROOT / "scripts/learning_worker_bridge.mjs"),
        stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL)
    lock = asyncio.Lock()
    async def worker(path, payload=None, method="POST"):
        async with lock:
            bridge.stdin.write((json.dumps({"path": path, "payload": payload, "method": method})+"\n").encode())
            await bridge.stdin.drain()
            line = await bridge.stdout.readline()
            if not line:
                raise RuntimeError("Worker test bridge stopped")
            result = json.loads(line)
            if result["status"] >= 400:
                raise HTTPException(status_code=result["status"], detail=result["data"].get("error", "Worker rejected input"))
            return result["data"]
    monkeypatch.setattr("app.core.d1_adapter.d1_adapter.call", worker)
    monkeypatch.setattr(settings, "DATA_BACKEND", "d1")
    monkeypatch.setattr(settings, "ENVIRONMENT", "test")
    monkeypatch.setattr(settings, "LEARNING_ENGINE_ENABLED", True)
    monkeypatch.setattr(settings, "LEARNING_CONTENT_PREVIEW", True)
    monkeypatch.setattr("app.services.planner.generation.gemini_client.configured", lambda: False)
    topics = list(csv.DictReader((ROOT / "document/CURRICULUM_REVIEW_QUEUE.csv").open(encoding="utf-8-sig")))
    topic = next(row for row in topics if row["subject_code"] == "MATH" and row["grade"] == "6")
    unit_id, version_id = str(uuid.uuid4()), str(uuid.uuid4())
    payload = {"unit": {"id": unit_id, "topic_id": topic["topic_id"], "code": "SYNTHETIC.TEST", "title": "Bài kiểm thử phép cộng",
                         "estimated_minutes": 30, "difficulty": 1},
               "version": {"id": version_id, "version": 1, "content_hash": "a"*64, "status": "draft", "origin": "human",
                           "objectives": [{"key": "addition", "text": "Thực hiện phép cộng đúng"}],
                           "blocks": [{"id": "concept", "type": "explanation", "title": "Khái niệm", "body": "Bài học tổng hợp kiểm thử phép cộng."},
                                      {"id": "summary", "type": "summary", "title": "Nhớ lại", "body": "Đối chiếu bước giải với đề bài."}],
                           "source_manifest": [{"title": "Synthetic test fixture", "url": "https://example.invalid/test"}]},
               "questions": [{"id": str(uuid.uuid4()), "type": "single_choice", "stage": stage, "objective_key": "addition",
                              "prompt": f"Câu kiểm thử {index}: 2 + 3 bằng bao nhiêu?", "options": [{"id": "a", "text": "5"}, {"id": "b", "text": "6"}],
                              "answer_key": {"answer": "a", "explanation": "Cộng hai với ba được năm.", "hints": ["Đếm thêm ba từ hai."]}}
                             for index, stage in enumerate(["warmup", "practice", "practice", "exit", "exit", "exit"])]}
    hash_body = {**payload, "version": {key: value for key, value in payload["version"].items()
                                        if key not in {"content_hash", "status", "review"}}}
    payload["version"]["content_hash"] = hashlib.sha256(json.dumps(hash_body, ensure_ascii=False,
        sort_keys=True, separators=(",", ":")).encode()).hexdigest()
    try:
        await worker("/internal/learning/content-publish", payload)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            parent = await client.post("/api/v1/auth/register", json={"email": f"parent-{uuid.uuid4()}@example.com", "password": "Test1234!", "full_name": "Test Parent", "role": "parent"})
            assert parent.status_code == 201, parent.text
            headers = {"Authorization": "Bearer "+parent.json()["data"]["access_token"]}
            async def request(method, path, data=None, expected=200, auth=headers):
                response = await client.request(method, "/api/v1"+path, json=data, headers=auth)
                assert response.status_code == expected, (path, response.text)
                return response.json().get("data")
            child = await request("POST", "/students", {"full_name": "Test Student", "grade": 6}, 201)
            base = "/students/"+child["id"]
            math = next(row for row in await request("GET", "/subjects?grade=6") if row["code"] == "MATH")
            await request("POST", base+"/subjects", {"subject_id": math["id"]}, 201)
            await request("POST", base+"/availability", {"weekday": 0, "start_time": "19:00", "end_time": "21:00"}, 201)
            email = f"child-{uuid.uuid4()}@example.com"
            await request("POST", base+"/account", {"email": email, "password": "Test1234!"}, 201)
            plan = await request("POST", base+"/plans/generate", {"week_start": "2030-01-07"}, 201)
            assert len(plan["tasks"]) == 1
            task_id = plan["tasks"][0]["id"]
            assert plan["tasks"][0]["completion_policy"] == "assessment_required"
            student_login = await request("POST", "/auth/login", {"email": email, "password": "Test1234!"})
            student_headers = {"Authorization": "Bearer "+student_login["access_token"]}
            session = await request("GET", f"/study-tasks/{task_id}/learning-session", auth=student_headers)
            serialized = json.dumps(session)
            assert "answer_key" not in serialized and "grading_json" not in serialized
            started = await request("POST", f"/study-tasks/{task_id}/attempts", {"event_id": str(uuid.uuid4())}, auth=student_headers)
            attempt = started["attempt"]
            attempt_path = "/learning-attempts/"+attempt["id"]
            complete = await client.post(f"/api/v1/study-tasks/{task_id}/complete", json={"event_id": str(uuid.uuid4()), "actual_minutes": 30, "difficulty_rating": 1, "confidence_rating": 5}, headers=student_headers)
            assert complete.status_code == 409
            early_submit = await client.post("/api/v1"+attempt_path+"/submit", json={"event_id": str(uuid.uuid4())}, headers=student_headers)
            assert early_submit.status_code == 422
            result = await request("PUT", attempt_path+"/checkpoint", {"event_id": str(uuid.uuid4()), "revision": attempt["revision"],
                        "step": "lesson", "completed_blocks": ["concept", "summary"]}, auth=student_headers)
            attempt = result["attempt"]
            for question in payload["questions"]:
                response = await request("POST", attempt_path+"/responses", {"event_id": str(uuid.uuid4()), "revision": attempt["revision"],
                                        "question_id": question["id"], "response": "a"}, auth=student_headers)
                attempt = response["attempt"]
            event = {"event_id": str(uuid.uuid4()), "confidence_rating": 5, "difficulty_rating": 2}
            for _ in range(2):
                await request("POST", attempt_path+"/submit", event, auth=student_headers)
            result = await request("GET", attempt_path+"/result", auth=student_headers)
            assert result["score"] == 100 and result["mastery_status"] == "provisional"
            report = await request("GET", base+"/learning-report?from=2026-01-01&to=2026-01-07", expected=200)
            assert report["summary"]["submitted_attempts"] == 0
            today = __import__("datetime").date.today().isoformat()
            report = await request("GET", base+f"/learning-report?from={today}&to={today}")
            assert report["summary"]["submitted_attempts"] == 1
            progress = await request("GET", base+"/progress/topics", auth=student_headers)
            studied = [row for row in progress if row["sessions_count"]]
            assert len(studied) == 1 and studied[0]["sessions_count"] == 1
    finally:
        bridge.stdin.close()
        await asyncio.wait_for(bridge.wait(), timeout=5)
