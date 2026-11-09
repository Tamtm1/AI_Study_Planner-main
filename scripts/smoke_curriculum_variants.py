"""Check branch filtering, preserved progress, grade changes and auth budgets on D1 local."""

import argparse
import asyncio
import copy
import json
import os
import subprocess
import sys
import uuid
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from dotenv import dotenv_values
from httpx import ASGITransport, AsyncClient

ROOT = Path(__file__).resolve().parents[1]
ADAPTER = ROOT / "cloudflare/d1-adapter"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--adapter-url", default="http://127.0.0.1:8787")
args = parser.parse_args()
sys.path.insert(0, str(ROOT / "backend"))
os.environ.update({
    "DATA_BACKEND": "d1", "ENVIRONMENT": "test", "APP_DEBUG": "false",
    "D1_ADAPTER_URL": args.adapter_url, "GEMINI_API_KEY": "test-gemini-key",
    "D1_ADAPTER_SECRET": dotenv_values(ADAPTER / ".dev.vars")["GATEWAY_SECRET"] or "",
})

from app.core.d1_adapter import d1_adapter  # noqa: E402
from app.core.security import decode_token  # noqa: E402
from app.main import app  # noqa: E402


def sql(command: str) -> list[dict]:
    result = subprocess.run([
        str(ADAPTER / "node_modules/.bin/wrangler"), "d1", "execute", "DB", "--local", "--json", "--command", command,
    ], cwd=ADAPTER, check=True, text=True, capture_output=True)
    return json.loads(result.stdout)[0]["results"]


async def main():
    suffix = uuid.uuid4().hex[:12]
    async with AsyncClient(transport=ASGITransport(app=app, client=(f"smoke-{suffix}", 50000)), base_url="http://test") as client:
        async def parent(label):
            response = await client.post("/api/v1/auth/register", json={
                "email": f"variant-{label}-{suffix}@example.com", "password": "Test1234!",
                "full_name": "Variant smoke parent", "role": "parent",
            })
            assert response.status_code == 201, response.text
            return {"Authorization": f"Bearer {response.json()['data']['access_token']}"}

        headers, other = await parent("owner"), await parent("other")
        child = await client.post("/api/v1/students", headers=headers, json={"full_name": "Variant smoke child", "grade": 8})
        assert child.status_code == 201, child.text
        student_id = child.json()["data"]["id"]
        base = f"/api/v1/students/{student_id}"
        catalog = (await client.get("/api/v1/subjects?grade=8", headers=headers)).json()["data"]
        info_id = next(s["id"] for s in catalog if s["code"] == "INFORMATICS")
        catalog_base = f"/api/v1/curriculum/grades/8/subjects/{info_id}"
        variants = (await client.get(f"{catalog_base}/variants", headers=headers)).json()["data"]
        assert len(variants) == 2 and all(v["topic_count"] == 2 for v in variants)
        first, second = variants
        common = (await client.get(f"{catalog_base}/topics", headers=headers)).json()["data"]
        branch_topics = (await client.get(f"{catalog_base}/topics", headers=headers,
                        params={"curriculum_variant_id": first["id"]})).json()["data"]
        assert len(common) == 7 and len(branch_topics) == 9
        assert all(t["curriculum_variant_id"] in (None, first["id"]) for t in branch_topics)
        selected = await client.post(f"{base}/subjects", headers=headers,
                    json={"subject_id": info_id, "curriculum_variant_id": first["id"]})
        assert selected.status_code == 201, selected.text
        selection_id = selected.json()["data"]["id"]
        selection_url = f"{base}/subjects/{selection_id}"
        assert (await client.put(selection_url, headers=other, json={"curriculum_variant_id": second["id"]})).status_code == 403

        grade9 = (await client.get("/api/v1/subjects?grade=9", headers=headers)).json()["data"]
        tech_id = next(s["id"] for s in grade9 if s["code"] == "TECHNOLOGY")
        tech = (await client.get(f"/api/v1/curriculum/grades/9/subjects/{tech_id}/variants", headers=headers)).json()["data"]
        assert len(tech) == 15 and all(v["topic_count"] == 1 for v in tech)
        assert (await client.put(selection_url, headers=headers, json={"curriculum_variant_id": tech[0]["id"]})).status_code == 422

        # Only this newly created test student receives a mastered common-core fixture.
        sql("INSERT INTO student_topic_progress(student_id,topic_id,mastery,sessions_count) VALUES " +
            ",".join(f"('{student_id}','{t['id']}',100,1)" for t in common))
        now = datetime.now(ZoneInfo("Asia/Ho_Chi_Minh"))
        monday = now.date() + timedelta(days=7 - now.weekday())
        for day in range(7):
            slot = await client.post(f"{base}/availability", headers=headers,
                       json={"weekday": day, "start_time": "18:00", "end_time": "21:00"})
            assert slot.status_code == 201, slot.text
        generated = await client.post(f"{base}/plans/generate", headers=headers, json={"week_start": monday.isoformat()})
        assert generated.status_code == 201, generated.text
        plan = generated.json()["data"]
        first_ids = {t["id"] for t in branch_topics if t["curriculum_variant_id"] == first["id"]}
        assert plan["tasks"] and all(t["topic_id"] in first_ids for t in plan["tasks"])
        assert (await client.put(selection_url, headers=headers, json={"curriculum_variant_id": second["id"]})).status_code == 409
        assert (await client.delete(selection_url, headers=headers)).status_code == 409

        wrong_topic = next(t for t in (await client.get(f"{catalog_base}/topics", headers=headers,
                         params={"curriculum_variant_id": second["id"]})).json()["data"] if t["curriculum_variant_id"] == second["id"])
        rejected = copy.deepcopy(plan["tasks"][0])
        command = {
            "plan": {"id": str(uuid.uuid4()), "student_id": student_id, "actor_id": decode_token(headers["Authorization"][7:])["sub"],
                     "title": "Wrong branch", "week_start": plan["week_start"], "week_end": plan["week_end"],
                     "generation_notes": "greedy-topics-v4;test", "goal_summary": plan["goal_summary"], "input_revision": 0},
            "tasks": [{**rejected, "id": str(uuid.uuid4()), "topic_id": wrong_topic["id"], "title": "Wrong branch",
                       "scheduled_start": rejected["start"], "scheduled_end": rejected["end"]}],
        }
        async with AsyncClient() as direct:
            denied = await direct.post(f"{args.adapter_url}/internal/plans/create", json=command,
                         headers={"x-gateway-secret": os.environ["D1_ADAPTER_SECRET"]})
        assert denied.status_code == 422, denied.text

        account = await client.post(f"{base}/account", headers=headers,
                    json={"email": f"variant-child-{suffix}@example.com", "password": "Test1234!"})
        assert account.status_code == 201, account.text
        login = await client.post("/api/v1/auth/login", json={"email": f"variant-child-{suffix}@example.com", "password": "Test1234!"})
        student_headers = {"Authorization": f"Bearer {login.json()['data']['access_token']}"}
        assert (await client.put(selection_url, headers=student_headers, json={})).status_code == 403
        archive_url = f"/api/v1/study-plans/{plan['id']}/archive"
        assert (await client.post(archive_url, headers=other)).status_code == 404
        assert (await client.post(archive_url, headers=student_headers)).status_code == 403
        task_id = plan["tasks"][0]["id"]
        started = await client.post(f"/api/v1/study-tasks/{task_id}/start", headers=student_headers,
                      json={"event_id": str(uuid.uuid4())})
        assert started.status_code == 200, started.text
        assert (await client.post(archive_url, headers=headers)).status_code == 409
        completed = await client.post(f"/api/v1/study-tasks/{task_id}/complete", headers=student_headers,
                        json={"event_id": str(uuid.uuid4()), "actual_minutes": 30, "difficulty_rating": 3, "confidence_rating": 4})
        assert completed.status_code == 200, completed.text
        assert (await client.post(archive_url, headers=headers)).status_code == 200
        assert (await client.post(archive_url, headers=headers)).status_code == 200
        archived = (await client.get(f"/api/v1/study-plans/{plan['id']}", headers=headers)).json()["data"]
        assert all(t["status"] in {"completed", "rescheduled"} for t in archived["tasks"])
        assert (await client.put(selection_url, headers=headers, json={"curriculum_variant_id": second["id"]})).status_code == 200
        progress = (await client.get(f"{base}/progress/topics", headers=student_headers)).json()["data"]
        assert not {t["topic_id"] for t in progress} & first_ids
        assert sql(f"SELECT sessions_count FROM student_topic_progress WHERE student_id='{student_id}' AND topic_id='{rejected['topic_id']}'")[0]["sessions_count"] == 1
        snapshot = await d1_adapter.call("/internal/planner/inputs", {
            "student_id": student_id, "actor_id": command["plan"]["actor_id"],
            "week_start": monday.isoformat(), "week_end": (monday + timedelta(days=7)).isoformat(),
        })
        assert not {t["id"] for t in snapshot["topics"]} & first_ids
        assert len(snapshot["fixed_tasks"]) == 1
        assert (await client.delete(selection_url, headers=headers)).status_code == 200
        changed = await client.patch(base, headers=headers, json={"grade": 9})
        assert changed.status_code == 200 and changed.json()["data"]["grade"] == 9, changed.text
        assert sql(f"SELECT COUNT(*) AS count FROM student_topic_progress WHERE student_id='{student_id}'")[0]["count"] == 8
        pe_id = next(s["id"] for s in grade9 if s["code"] == "PHYSICAL_EDUCATION")
        pe_base = f"/api/v1/curriculum/grades/9/subjects/{pe_id}"
        sports = (await client.get(f"{pe_base}/variants", headers=headers)).json()["data"]
        assert len(sports) == 12 and all(s["topic_count"] == 2 for s in sports)
        sport = sports[0]
        sport_topics = (await client.get(f"{pe_base}/topics", headers=headers,
                         params={"curriculum_variant_id": sport["id"]})).json()["data"]
        assert len(sport_topics) == 6
        assert (await client.post(f"{base}/subjects", headers=headers,
                    json={"subject_id": pe_id, "curriculum_variant_id": sport["id"]})).status_code == 201
        common_sport = [t for t in sport_topics if not t["curriculum_variant_id"]]
        sql("INSERT INTO student_topic_progress(student_id,topic_id,mastery,sessions_count) VALUES " +
            ",".join(f"('{student_id}','{t['id']}',100,1)" for t in common_sport))
        sport_plan = await client.post(f"{base}/plans/generate", headers=headers, json={"week_start": monday.isoformat()})
        assert sport_plan.status_code == 201, sport_plan.text
        sport_ids = {t["id"] for t in sport_topics if t["curriculum_variant_id"]}
        assert sport_plan.json()["data"]["tasks"] and all(t["topic_id"] in sport_ids for t in sport_plan.json()["data"]["tasks"])
        print("branches: Informatics/15 Technology modules/12 sports; filtering/write guard/roles/archive/grade preserve progress")

        # Exercise the shared limiter through the public endpoint, using an absent email.
        for _ in range(30):
            failed = await client.post("/api/v1/auth/login", json={"email": f"rate-{suffix}@example.com", "password": "incorrect"})
            assert failed.status_code == 401, failed.text
        limited = await client.post("/api/v1/auth/login", json={"email": f"rate-{suffix}@example.com", "password": "incorrect"})
        assert limited.status_code == 429 and 1 <= int(limited.headers["Retry-After"]) <= 900
        assert limited.json()["detail"] == "AUTH_RATE_LIMITED"
        print("auth: D1 budget is atomic, attempt 31 is rejected with Retry-After")


if __name__ == "__main__":
    asyncio.run(main())
