"""Exercise simultaneous completion and stale regeneration through FastAPI and real D1 LOCAL."""

import argparse
import asyncio
import os
import secrets
import sys
import uuid
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

from dotenv import dotenv_values
from httpx import ASGITransport, AsyncClient

ROOT = Path(__file__).resolve().parents[1]


async def exercise(app, generation):
    suffix = uuid.uuid4().hex[:12]
    async with AsyncClient(transport=ASGITransport(app=app, client=(f"reliability-{suffix}", 50000)), base_url="http://test") as client:
        async def call(method, path, *, headers=None, data=None, status=200):
            response = await client.request(method, "/api/v1" + path, headers=headers, json=data)
            assert response.status_code == status, f"{method} {path}: expected {status}, got {response.status_code}"
            return response.json()["data"]

        parent = await call("POST", "/auth/register", data={"email": f"race-parent-{suffix}@example.com", "password": "Test1234!",
                           "full_name": "Reliability parent", "role": "parent"}, status=201)
        parent_headers = {"Authorization": "Bearer " + parent["access_token"]}
        child = await call("POST", "/students", headers=parent_headers, data={"full_name": "Reliability child", "grade": 6}, status=201)
        base = f"/students/{child['id']}"
        math = next(row for row in await call("GET", "/subjects?grade=6", headers=parent_headers) if row["code"] == "MATH")
        await call("POST", base + "/subjects", headers=parent_headers,
                   data={"subject_id": math["id"], "strength_level": 2, "target_level": 4}, status=201)
        await call("POST", base + "/availability", headers=parent_headers,
                   data={"weekday": 0, "start_time": "18:00", "end_time": "21:00"}, status=201)
        await call("POST", base + "/goals", headers=parent_headers,
                   data={"title": "One hour each week", "weekly_hours_target": 1}, status=201)
        email = f"race-student-{suffix}@example.com"
        await call("POST", base + "/account", headers=parent_headers, data={"email": email, "password": "Test1234!"}, status=201)
        student = await call("POST", "/auth/login", data={"email": email, "password": "Test1234!"})
        student_headers = {"Authorization": "Bearer " + student["access_token"]}
        today = datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).date()
        week = (today + timedelta(days=7 - today.weekday())).isoformat()
        plan = await call("POST", base + "/plans/generate", headers=parent_headers, data={"week_start": week}, status=201)
        assert len(plan["tasks"]) == 2
        task, waiting = plan["tasks"]
        event = str(uuid.uuid4())
        payload = {"event_id": event, "actual_minutes": 30, "difficulty_rating": 3, "confidence_rating": 4}
        responses = await asyncio.gather(*[client.post(f"/api/v1/study-tasks/{task['id']}/complete",
                                   headers=student_headers, json=payload) for _ in range(2)])
        assert all(response.status_code == 200 for response in responses)
        assert sum(response.json()["data"]["idempotent"] is False for response in responses) == 1
        progress = await call("GET", base + "/progress/topics", headers=student_headers)
        studied = next(row for row in progress if row["topic_id"] == task["topic_id"])
        assert studied["sessions_count"] == 1 and studied["mastery"] == 80
        wrong_action = await client.post(f"/api/v1/study-tasks/{task['id']}/skip", headers=student_headers, json={"event_id": event})
        assert wrong_action.status_code == 409
        print("D1 concurrent completion: one event applies progress once; action key reuse rejected.")

        # Pause after the snapshot/validation, at the point where Gemini normally runs.
        entered, release = asyncio.Event(), asyncio.Event()
        original = generation.enrich_tasks

        async def held_enrichment(*args, **kwargs):
            entered.set()
            await asyncio.wait_for(release.wait(), timeout=10)
            return await original(*args, **kwargs)

        generation.enrich_tasks = held_enrichment
        pending = asyncio.create_task(client.post("/api/v1" + base + "/plans/regenerate", headers=parent_headers,
                                                  json={"week_start": week, "generation_key": str(uuid.uuid4())}))
        try:
            await asyncio.wait_for(entered.wait(), timeout=10)
            await call("POST", f"/study-tasks/{waiting['id']}/start", headers=student_headers, data={"event_id": str(uuid.uuid4())})
            release.set()
            response = await pending
            assert response.status_code == 409 and response.json()["detail"] == "planner_inputs_changed"
        finally:
            release.set()
            if not pending.done():
                await pending
            generation.enrich_tasks = original
        current = await call("GET", base + "/plans/current?week_start=" + week, headers=parent_headers)
        assert {row["id"] for row in current["tasks"]} == {row["id"] for row in plan["tasks"]}
        assert next(row for row in current["tasks"] if row["id"] == waiting["id"])["status"] == "in_progress"
        assert next(row for row in current["tasks"] if row["id"] == task["id"])["status"] == "completed"
        print("D1 stale regeneration: concurrent start causes 409; both original sessions remain unchanged.")
        await call("POST", f"/study-tasks/{waiting['id']}/skip", headers=student_headers, data={"event_id": str(uuid.uuid4())})
        await call("POST", f"/study-plans/{plan['id']}/archive", headers=parent_headers)
        await call("DELETE", base, headers=parent_headers)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--adapter-url", default="http://127.0.0.1:8787")
    args = parser.parse_args()
    url = urlsplit(args.adapter_url)
    if url.scheme != "http" or url.hostname not in {"127.0.0.1", "localhost"} or url.username or url.password or url.query or url.fragment or url.path:
        raise SystemExit("This smoke only supports a local loopback adapter URL")
    os.environ.update({"DATA_BACKEND": "d1", "ENVIRONMENT": "test", "APP_DEBUG": "false", "GEMINI_API_KEY": "",
                       "SECRET_KEY": secrets.token_urlsafe(48), "D1_ADAPTER_URL": args.adapter_url,
                       "D1_ADAPTER_SECRET": dotenv_values(ROOT / "cloudflare/d1-adapter/.dev.vars")["GATEWAY_SECRET"] or ""})
    sys.path.insert(0, str(ROOT / "backend"))
    from app.main import app
    from app.services.planner import generation
    asyncio.run(exercise(app, generation))


if __name__ == "__main__":
    main()
