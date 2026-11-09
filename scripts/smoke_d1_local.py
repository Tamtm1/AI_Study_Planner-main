"""Local D1 end-to-end smoke: run with the adapter and migrations ready."""
import argparse
import asyncio
import json
import os
import subprocess
import sys
import time
import uuid
from datetime import datetime, timedelta, timezone
from datetime import time as clock_time
from pathlib import Path
from unittest.mock import patch
from zoneinfo import ZoneInfo

from dotenv import dotenv_values
from httpx import ASGITransport, AsyncClient

ROOT = Path(__file__).resolve().parents[1]
ADAPTER = ROOT / "cloudflare" / "d1-adapter"
REFRESH_COOKIE = "study_planner_refresh"
FRONTEND_ORIGIN = "http://localhost:5173"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--live-gemini", action="store_true", help="Use the configured Gemini key for plan generation")
parser.add_argument("--adapter-url", default="http://127.0.0.1:8787", help="Local D1 Worker URL")
args = parser.parse_args()
sys.path.insert(0, str(ROOT / "backend"))
os.environ["APP_DEBUG"] = "false"
os.environ["DATA_BACKEND"] = "d1"
os.environ["D1_ADAPTER_URL"] = args.adapter_url
os.environ["D1_ADAPTER_SECRET"] = dotenv_values(ADAPTER / ".dev.vars")["GATEWAY_SECRET"] or ""
if not args.live_gemini:
    os.environ["GEMINI_API_KEY"] = "test-gemini-key"

from app.core.d1_adapter import d1_adapter  # noqa: E402
from app.core.security import decode_token  # noqa: E402
from app.main import app  # noqa: E402


def sql(command: str) -> list[dict]:
    result = subprocess.run(
        [str(ADAPTER / "node_modules/.bin/wrangler"), "d1", "execute", "DB", "--local", "--json", "--command", command],
        cwd=ADAPTER,
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(result.stdout)[0]["results"]


async def main() -> None:
    suffix = uuid.uuid4().hex[:12]
    async with AsyncClient() as direct_client:
        unauthenticated = await direct_client.get(f"{args.adapter_url}/health")
        assert unauthenticated.status_code == 401
    async with AsyncClient(transport=ASGITransport(app=app, client=(f"smoke-{suffix}", 50000)), base_url="http://test") as client:
        async def register(role: str, label: str | None = None):
            label = label or role
            t0 = time.perf_counter()
            response = await client.post("/api/v1/auth/register", json={
                "email": f"{label}-{suffix}@example.com",
                "password": "Test1234!",
                "full_name": f"Smoke {role}",
                "role": role,
            })
            assert response.status_code == 201, response.text
            token = response.json()["data"]["access_token"]
            assert "refresh_token" not in response.json()["data"]
            refresh_token = response.cookies[REFRESH_COOKIE]
            print(f"register {label}: {round((time.perf_counter()-t0)*1000)} ms")
            return decode_token(token)["sub"], token, refresh_token

        parent_id, parent_token, parent_refresh = await register("parent")
        other_parent_id, other_parent_token, _ = await register("parent", "other-parent")
        assert (await client.post("/api/v1/auth/register", json={
            "email": f"orphan-{suffix}@example.com", "password": "Test1234!",
            "full_name": "Orphan student", "role": "student",
        })).status_code == 400
        assert (await client.post("/api/v1/auth/login", json={"email": f"parent-{suffix}@example.com", "password": "Test1234!"})).status_code == 200
        assert (await client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {parent_token}"})).status_code == 200
        assert (await client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {parent_refresh}"})).status_code == 401
        rotated = await client.post("/api/v1/auth/refresh", json={}, headers={
            "Origin": FRONTEND_ORIGIN, "Cookie": f"{REFRESH_COOKIE}={parent_refresh}",
        })
        assert rotated.status_code == 200, rotated.text
        assert "refresh_token" not in rotated.json()["data"]
        assert (await client.post("/api/v1/auth/refresh", json={}, headers={
            "Origin": FRONTEND_ORIGIN, "Cookie": f"{REFRESH_COOKIE}={parent_refresh}",
        })).status_code == 401
        new_refresh = rotated.cookies[REFRESH_COOKIE]
        assert (await client.post("/api/v1/auth/logout", json={}, headers={
            "Origin": FRONTEND_ORIGIN, "Cookie": f"{REFRESH_COOKIE}={new_refresh}",
        })).status_code == 200
        assert (await client.post("/api/v1/auth/refresh", json={}, headers={
            "Origin": FRONTEND_ORIGIN, "Cookie": f"{REFRESH_COOKIE}={new_refresh}",
        })).status_code == 401
        print("refresh rotation and logout: replay rejected")
        await client.post("/api/v1/auth/login", json={"email": f"parent-{suffix}@example.com", "password": "Test1234!"})
        assert (await client.post("/api/v1/auth/refresh", json={})).status_code == 403
        assert (await client.post("/api/v1/auth/refresh", json={}, headers={"Origin": "https://evil.example"})).status_code == 403
        cookie_refresh = await client.post("/api/v1/auth/refresh", json={}, headers={"Origin": FRONTEND_ORIGIN})
        assert cookie_refresh.status_code == 200, cookie_refresh.text
        assert (await client.post("/api/v1/auth/logout", json={}, headers={"Origin": FRONTEND_ORIGIN})).status_code == 200
        assert (await client.post("/api/v1/auth/refresh", json={}, headers={"Origin": FRONTEND_ORIGIN})).status_code == 401
        print("HttpOnly cookie refresh: allowed origin only")

        headers = {"Authorization": f"Bearer {parent_token}"}
        other_headers = {"Authorization": f"Bearer {other_parent_token}"}
        invalid = await client.post("/api/v1/students", json={"full_name": "Invalid", "grade": 5}, headers=headers)
        assert invalid.status_code == 422
        child = await client.post("/api/v1/students", json={
            "full_name": "Smoke Child", "grade": 7, "timezone": "Asia/Ho_Chi_Minh",
        }, headers=headers)
        assert child.status_code == 201, child.text
        student_id = child.json()["data"]["id"]
        assert child.json()["data"]["has_login"] is False
        assert len((await client.get("/api/v1/students", headers=headers)).json()["data"]) == 1
        assert (await client.get(f"/api/v1/students/{student_id}", headers=other_headers)).status_code == 404
        assert (await client.patch(f"/api/v1/students/{student_id}", json={"grade": 8}, headers=other_headers)).status_code == 404
        assert (await client.post(f"/api/v1/students/{student_id}/account", json={
            "email": f"child-{suffix}@example.com", "password": "Test1234!",
        }, headers=other_headers)).status_code == 404
        patched = await client.patch(f"/api/v1/students/{student_id}", json={"grade": 8}, headers=headers)
        assert patched.status_code == 200 and patched.json()["data"]["grade"] == 8
        provisioned = await client.post(f"/api/v1/students/{student_id}/account", json={
            "email": f"child-{suffix}@example.com", "password": "Test1234!",
        }, headers=headers)
        assert provisioned.status_code == 201, provisioned.text
        assert (await client.post(f"/api/v1/students/{student_id}/account", json={
            "email": f"child-{suffix}@example.com", "password": "Test1234!",
        }, headers=headers)).status_code == 409
        child_login = await client.post("/api/v1/auth/login", json={
            "email": f"child-{suffix}@example.com", "password": "Test1234!",
        })
        assert child_login.status_code == 200, child_login.text
        student_token = child_login.json()["data"]["access_token"]
        assert "refresh_token" not in child_login.json()["data"]
        student_refresh = child_login.cookies[REFRESH_COOKIE]
        student_user_id = decode_token(student_token)["sub"]
        assert (await client.get(f"/api/v1/students/{student_id}", headers={"Authorization": f"Bearer {student_token}"})).status_code == 200
        assert (await client.get("/api/v1/students/me", headers={"Authorization": f"Bearer {student_token}"})).status_code == 200
        assert (await client.patch(f"/api/v1/students/{student_id}", json={"grade": 9}, headers={"Authorization": f"Bearer {student_token}"})).status_code == 403
        print("parent creates child, provisions login, cross-parent access denied")

        goal_url = f"/api/v1/students/{student_id}/goals"
        payload = {"title": "Finish algebra practice", "priority": "high", "weekly_hours_target": 4}
        assert (await client.post(goal_url, json=payload, headers=other_headers)).status_code == 403
        created = await client.post(goal_url, json=payload, headers=headers)
        assert created.status_code == 201, created.text
        goal_id = created.json()["data"]["id"]
        listed = await client.get(goal_url, headers=headers)
        assert listed.status_code == 200 and len(listed.json()["data"]) == 1, listed.text
        read = await client.get(f"{goal_url}/{goal_id}", headers=headers)
        assert read.status_code == 200 and read.json()["data"]["title"] == payload["title"]
        updated = await client.put(f"{goal_url}/{goal_id}", json={**payload, "title": "Updated algebra practice"}, headers=headers)
        assert updated.status_code == 200, updated.text
        read = await client.get(f"{goal_url}/{goal_id}", headers=headers)
        assert read.json()["data"]["title"] == "Updated algebra practice"
        student_list = await client.get(goal_url, headers={"Authorization": f"Bearer {student_token}"})
        assert student_list.status_code == 200
        assert (await client.delete(f"{goal_url}/{goal_id}", headers=headers)).status_code == 200
        assert (await client.get(f"{goal_url}/{goal_id}", headers=headers)).status_code == 404
        print("goal CRUD and ownership: other parent denied")

        catalog = await client.get("/api/v1/subjects?grade=8", headers=headers)
        assert catalog.status_code == 200, catalog.text
        subjects = catalog.json()["data"]
        assert len(subjects) == 14
        math_id = next(row["id"] for row in subjects if row["code"] == "MATH")
        local_education = next(row for row in subjects if row["code"] == "LOCAL_EDUCATION")
        assert local_education["verified_topic_count"] == 0
        grade7 = (await client.get("/api/v1/subjects?grade=7", headers=headers)).json()["data"]
        assert len(grade7) == 14
        selection_url = f"/api/v1/students/{student_id}/subjects"
        assert (await client.post(selection_url, json={"subject_id": grade7[0]["id"]}, headers=headers)).status_code == 422
        unsupported = await client.post(selection_url, json={"subject_id": local_education["id"]}, headers=headers)
        assert unsupported.status_code == 422 and unsupported.json()["detail"] == "subject_has_no_topics"
        for code in ("FOREIGN_LANGUAGE_2", "ETHNIC_LANGUAGE"):
            optional_language = next(row for row in subjects if row["code"] == code)
            outside_scope = await client.post(selection_url, json={"subject_id": optional_language["id"]}, headers=headers)
            assert outside_scope.status_code == 422 and outside_scope.json()["detail"] == "subject_out_of_scope"
        assert (await client.post(selection_url, json={"subject_id": math_id}, headers=other_headers)).status_code == 403
        selected = await client.post(selection_url, json={
            "subject_id": math_id, "strength_level": 2, "target_level": 4,
            "is_weak_subject": True, "is_goal_subject": True,
        }, headers=headers)
        assert selected.status_code == 201, selected.text
        selection_id = selected.json()["data"]["id"]
        assert (await client.post(selection_url, json={"subject_id": math_id}, headers=headers)).status_code == 409
        assert (await client.get(selection_url, headers=other_headers)).status_code == 403
        assert len((await client.get(selection_url, headers={"Authorization": f"Bearer {student_token}"})).json()["data"]) == 1
        assert (await client.put(f"{selection_url}/{selection_id}", json={
            "strength_level": 3, "target_level": 5, "is_weak_subject": False,
        }, headers=headers)).status_code == 200
        assert (await client.post(goal_url, json={**payload, "subject_id": grade7[0]["id"]}, headers=headers)).status_code != 201
        linked_goal = await client.post(goal_url, json={**payload, "subject_id": math_id}, headers=headers)
        assert linked_goal.status_code == 201, linked_goal.text
        assert (await client.get(f"{goal_url}/{linked_goal.json()['data']['id']}", headers=headers)).json()["data"]["subject_id"] == math_id
        assert (await client.patch(f"/api/v1/students/{student_id}", json={"grade": 9}, headers=headers)).status_code == 409
        assert (await client.delete(f"{selection_url}/{selection_id}", headers=headers)).status_code == 409
        assert (await client.delete(f"{goal_url}/{linked_goal.json()['data']['id']}", headers=headers)).status_code == 200

        settings_url = f"/api/v1/students/{student_id}/settings"
        current_settings = await client.get(settings_url, headers=headers)
        assert current_settings.status_code == 200 and current_settings.json()["data"]["session_minutes"] == 30
        assert (await client.put(settings_url, json={"session_minutes": 61}, headers=headers)).status_code == 422
        assert (await client.put(settings_url, json={"session_minutes": 40}, headers=other_headers)).status_code == 403
        saved_settings = await client.put(settings_url, json={"session_minutes": 40}, headers=headers)
        assert saved_settings.status_code == 200 and saved_settings.json()["data"]["session_minutes"] == 40

        local_today = datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).date()
        days_until_monday = (7 - local_today.weekday()) % 7 or 7
        week_start = local_today + timedelta(days=days_until_monday)
        preview_url = f"/api/v1/students/{student_id}/plans/preview?week_start={week_start.isoformat()}"
        incomplete = await client.get(preview_url, headers=headers)
        assert incomplete.status_code == 422 and incomplete.json()["detail"]["code"] == "PLANNER_INPUT_INCOMPLETE"
        assert (await client.get(preview_url, headers=other_headers)).status_code == 404

        paths = {"availability": {"weekday": 1, "start_time": "18:00", "end_time": "21:00"},
                 "extra-classes": {"weekday": 1, "start_time": "18:00", "end_time": "19:30", "subject_name": "Toán"},
                 "blocked-times": {"weekday": 1, "start_time": "19:30", "end_time": "20:00", "label": "Ăn tối"},
                 "school-schedule": {"weekday": 1, "start_time": "07:00", "end_time": "11:30", "subject_name": "Trường"}}
        for kind, slot in paths.items():
            url = f"/api/v1/students/{student_id}/{kind}"
            assert (await client.post(url, json=slot, headers=other_headers)).status_code == 403
            created_slot = await client.post(url, json=slot, headers=headers)
            assert created_slot.status_code == 201, (kind, created_slot.text)
            slot_id = created_slot.json()["data"]["id"]
            assert len((await client.get(url, headers=headers)).json()["data"]) == 1
            assert (await client.post(url, json=slot, headers=headers)).status_code == 409
            assert (await client.get(url, headers=other_headers)).status_code == 403
            assert (await client.put(f"{url}/{slot_id}", json=slot, headers=headers)).status_code == 200
            assert (await client.delete(f"{url}/{slot_id}", headers=other_headers)).status_code == 403
        print("Sprint 2: catalog, subject selection, settings, four schedule types and ownership")

        preview = await client.get(preview_url, headers=headers)
        assert preview.status_code == 200, preview.text
        tuesday = preview.json()["data"]["days"][1]
        assert [(row["start"][11:16], row["end"][11:16]) for row in tuesday["free_windows"]] == [("20:00", "21:00")]
        assert [(row["start"][11:16], row["end"][11:16]) for row in tuesday["slots"]] == [("20:00", "20:40")]
        assert (await client.get(preview_url, headers={"Authorization": f"Bearer {student_token}"})).status_code == 200
        assert (await client.get(f"/api/v1/students/{student_id}/plans/preview?week_start={(week_start + timedelta(days=1)).isoformat()}", headers=headers)).status_code == 422

        active_plan_id, fixed_task_id = str(uuid.uuid4()), str(uuid.uuid4())
        tuesday_date = week_start + timedelta(days=1)
        local_zone = ZoneInfo("Asia/Ho_Chi_Minh")
        fixed_start = datetime.combine(tuesday_date, clock_time(20, 15), local_zone).astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
        fixed_end = datetime.combine(tuesday_date, clock_time(20, 45), local_zone).astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
        sql(f"INSERT INTO study_plans (id, student_id, title, start_date, end_date, status) VALUES ('{active_plan_id}', '{student_id}', 'Fixed task plan', '{week_start}', '{week_start + timedelta(days=6)}', 'active'); INSERT INTO study_tasks (id, study_plan_id, title, scheduled_start, scheduled_end) VALUES ('{fixed_task_id}', '{active_plan_id}', 'Already scheduled', '{fixed_start}', '{fixed_end}')")
        with_fixed = await client.get(preview_url, headers=headers)
        assert with_fixed.status_code == 200, with_fixed.text
        tuesday = with_fixed.json()["data"]["days"][1]
        assert [(row["start"][11:16], row["end"][11:16]) for row in tuesday["free_windows"]] == [("20:00", "20:15"), ("20:45", "21:00")]
        print("Sprint 3: preview subtracts school, extra, rest and fixed tasks")

        plan_id, task_id = str(uuid.uuid4()), str(uuid.uuid4())
        sql(f"INSERT INTO study_plans (id, student_id, title, start_date, end_date, status) VALUES ('{plan_id}', '{student_id}', 'Smoke plan', '2026-09-26', '2026-09-27', 'active'); INSERT INTO study_tasks (id, study_plan_id, title, scheduled_start, scheduled_end) VALUES ('{task_id}', '{plan_id}', 'Smoke task', '2026-09-26T12:00:00Z', '2026-09-26T12:45:00Z')")
        command = {"task_id": task_id, "student_id": student_id, "actor_id": student_user_id, "event_id": str(uuid.uuid4()), "completed_at": "2026-09-26T12:46:00Z", "actual_minutes": 40, "difficulty_rating": 3, "confidence_rating": 3}
        t0 = time.perf_counter()
        assert (await d1_adapter.call("/internal/tasks/complete", command))["status"] == "completed"
        print(f"complete task batch: {round((time.perf_counter()-t0)*1000)} ms")
        repeated = await d1_adapter.call("/internal/tasks/complete", command)
        assert repeated["status"] == "completed" and repeated["idempotent"] is True
        assert sql(f"SELECT COUNT(*) AS count FROM task_histories WHERE task_id = '{task_id}' AND status='completed'")[0]["count"] == 1
        print("idempotency: one completion history")

        additional = await client.post(f"/api/v1/students/{student_id}/availability", json={
            "weekday": 2, "start_time": "18:00", "end_time": "20:00",
        }, headers=headers)
        assert additional.status_code == 201, additional.text
        plan_week = week_start + timedelta(days=7)
        plan_url = f"/api/v1/students/{student_id}/plans"
        generated = await client.post(f"{plan_url}/generate", json={
            "week_start": plan_week.isoformat(),
        }, headers=headers)
        assert generated.status_code == 201, generated.text
        plan = generated.json()["data"]
        assert len(plan["tasks"]) >= 3 and plan["total_minutes"] > 0
        assert all(task["subject_id"] == math_id and task["topic_id"] for task in plan["tasks"])
        assert plan["goal_summary"]["target_minutes"] == 300
        assert plan["goal_summary"]["scheduled_minutes"] == plan["total_minutes"]
        assert plan["goal_summary"]["shortfall_minutes"] == max(0, 300 - plan["total_minutes"])
        assert plan["goal_summary"]["shortfall_reason"] == "INSUFFICIENT_TIME"
        assert len({task["start"][:10] for task in plan["tasks"]}) >= 2
        expected_ai_status = "generated" if args.live_gemini else "fallback"
        assert all(task["ai_status"] == expected_ai_status for task in plan["tasks"])
        parent_overview = await client.get("/api/v1/parents/dashboard", headers=headers)
        assert parent_overview.status_code == 200, parent_overview.text
        overview = next(item for item in parent_overview.json()["data"]["students"]
                        if item["student"]["id"] == student_id)
        assert any(task["id"] in {item["id"] for item in plan["tasks"]}
                   for task in overview["upcoming_tasks"]), overview["upcoming_tasks"]
        current = await client.get(f"{plan_url}/current?week_start={plan_week}", headers=headers)
        assert current.status_code == 200 and current.json()["data"]["id"] == plan["id"], current.text
        assert current.json()["data"]["goal_summary"] == plan["goal_summary"]
        duplicate = await client.post(f"{plan_url}/generate", json={
            "week_start": plan_week.isoformat(),
        }, headers=headers)
        assert duplicate.status_code == 409 and duplicate.json()["detail"] == "active_plan_exists"
        assert (await client.post(f"{plan_url}/generate", json={
            "week_start": plan_week.isoformat(),
        }, headers=other_headers)).status_code == 404
        print(f"Sprint 4/6: plan saved with fixed slots and Gemini {expected_ai_status}")

        generated_task_id = plan["tasks"][0]["id"]
        task_range = await client.get(f"/api/v1/students/{student_id}/tasks", params={
            "from": plan_week.isoformat(), "to": (plan_week + timedelta(days=6)).isoformat(),
        }, headers={"Authorization": f"Bearer {student_token}"})
        assert task_range.status_code == 200 and len(task_range.json()["data"]) == len(plan["tasks"]), task_range.text
        completion_id = str(uuid.uuid4())
        completion = await client.post(f"/api/v1/study-tasks/{generated_task_id}/complete", json={
            "event_id": completion_id, "actual_minutes": 35,
            "difficulty_rating": 3, "confidence_rating": 3,
        }, headers={"Authorization": f"Bearer {student_token}"})
        assert completion.status_code == 200, completion.text
        assert completion.json()["data"]["mastery"] == 60
        repeated_completion = await client.post(f"/api/v1/study-tasks/{generated_task_id}/complete", json={
            "event_id": completion_id, "actual_minutes": 35,
            "difficulty_rating": 3, "confidence_rating": 3,
        }, headers={"Authorization": f"Bearer {student_token}"})
        assert repeated_completion.status_code == 200 and repeated_completion.json()["data"]["idempotent"] is True
        progress = await client.get(f"/api/v1/students/{student_id}/progress/topics", headers=headers)
        assert progress.status_code == 200 and any(row["topic_id"] == plan["tasks"][0]["topic_id"] for row in progress.json()["data"]), progress.text
        mastery_before_skip = {row["topic_id"]: row["mastery"] for row in progress.json()["data"]}
        skipped_task_id = plan["tasks"][1]["id"]
        skipped = await client.post(f"/api/v1/study-tasks/{skipped_task_id}/skip", json={
            "event_id": str(uuid.uuid4()), "feedback_note": "Cần chuyển sang hôm khác",
        }, headers={"Authorization": f"Bearer {student_token}"})
        assert skipped.status_code == 200 and skipped.json()["data"]["status"] == "skipped", skipped.text
        progress_after_skip = await client.get(f"/api/v1/students/{student_id}/progress/topics", headers=headers)
        assert progress_after_skip.status_code == 200
        assert {row["topic_id"]: row["mastery"] for row in progress_after_skip.json()["data"]} == mastery_before_skip
        started_task_id = plan["tasks"][2]["id"]
        started = await client.post(f"/api/v1/study-tasks/{started_task_id}/start", json={
            "event_id": str(uuid.uuid4()),
        }, headers={"Authorization": f"Bearer {student_token}"})
        assert started.status_code == 200 and started.json()["data"]["status"] == "in_progress", started.text
        print("Sprint 5: task completion updates mastery exactly once")

        generation_key = str(uuid.uuid4())
        regenerated = await client.post(f"{plan_url}/regenerate", json={
            "week_start": plan_week.isoformat(), "generation_key": generation_key,
        }, headers=headers)
        assert regenerated.status_code == 200, regenerated.text
        revised = regenerated.json()["data"]
        assert revised["id"] == plan["id"]
        assert any(task["id"] == generated_task_id and task["status"] == "completed" for task in revised["tasks"])
        assert any(task["id"] == started_task_id and task["status"] == "in_progress" for task in revised["tasks"])
        daily_minutes = {}
        for task in revised["tasks"]:
            if task["status"] in {"skipped", "missed", "rescheduled"}:
                continue  # Historical outcomes remain visible but no longer reserve study time.
            day = datetime.fromisoformat(task["start"]).astimezone(local_zone).date()
            daily_minutes[day] = daily_minutes.get(day, 0) + task["planned_minutes"]
        assert revised["total_minutes"] == sum(daily_minutes.values())
        assert revised["goal_summary"]["scheduled_minutes"] == revised["total_minutes"]
        history = await client.get(plan_url, headers=headers)
        assert history.status_code == 200
        listed = next(item for item in history.json()["data"] if item["id"] == plan["id"])
        assert listed["total_minutes"] == revised["total_minutes"]
        assert listed["task_count"] == len([task for task in revised["tasks"] if task["status"] not in {"skipped", "missed", "rescheduled"}])
        assert all(minutes <= saved_settings.json()["data"]["max_daily_minutes"]
                   for minutes in daily_minutes.values()), daily_minutes
        old_pending_ids = {task["id"] for task in plan["tasks"][3:]}
        assert old_pending_ids.isdisjoint({task["id"] for task in revised["tasks"]})
        retry = await client.post(f"{plan_url}/regenerate", json={
            "week_start": plan_week.isoformat(), "generation_key": generation_key,
        }, headers=headers)
        assert retry.status_code == 200 and retry.json()["data"]["id"] == plan["id"], retry.text
        capped_goal = await client.post(goal_url, json={
            "title": "Học một giờ mỗi tuần", "priority": "high", "weekly_hours_target": 1,
        }, headers=headers)
        assert capped_goal.status_code == 201, capped_goal.text
        capped = await client.post(f"{plan_url}/regenerate", json={
            "week_start": plan_week.isoformat(), "generation_key": str(uuid.uuid4()),
        }, headers=headers)
        assert capped.status_code == 200, capped.text
        capped_plan = capped.json()["data"]
        assert capped_plan["goal_summary"]["target_minutes"] == 60
        assert capped_plan["goal_summary"]["shortfall_minutes"] == 0
        assert capped_plan["goal_summary"]["shortfall_reason"] is None
        assert {task["status"] for task in capped_plan["tasks"]}.isdisjoint({"pending"})
        conflicting_goal = await client.post(goal_url, json={
            "title": "Hai giờ Toán", "subject_id": math_id,
            "priority": "high", "weekly_hours_target": 2,
        }, headers=headers)
        assert conflicting_goal.status_code == 201, conflicting_goal.text
        conflict_preview = await client.get(preview_url, headers=headers)
        assert conflict_preview.status_code == 422
        assert conflict_preview.json()["detail"]["code"] == "GOAL_HOURS_CONFLICT"
        assert (await client.delete(f"{goal_url}/{conflicting_goal.json()['data']['id']}",
                                    headers=headers)).status_code == 200
        student_dashboard = await client.get(f"/api/v1/students/{student_id}/dashboard", headers={
            "Authorization": f"Bearer {student_token}",
        })
        parent_dashboard = await client.get("/api/v1/parents/dashboard", headers=headers)
        assert student_dashboard.status_code == 200, student_dashboard.text
        assert parent_dashboard.status_code == 200, parent_dashboard.text
        print("Sprint 5/6: regeneration preserves completed task; dashboards load")

        assert (await client.delete(f"/api/v1/students/{student_id}", headers=other_headers)).status_code == 404
        assert (await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {student_token}"})).status_code == 200
        assert (await client.delete(f"/api/v1/students/{student_id}", headers=headers)).status_code == 200
        assert (await client.get(f"/api/v1/students/{student_id}", headers=headers)).status_code == 404
        assert (await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {student_token}"})).status_code == 401
        assert (await client.post("/api/v1/auth/refresh", json={}, headers={
            "Origin": FRONTEND_ORIGIN, "Cookie": f"{REFRESH_COOKIE}={student_refresh}",
        })).status_code == 401
        print("archive: child account disabled and profile hidden")

        quota_child = await client.post("/api/v1/students", json={
            "full_name": "Quota Smoke Child", "grade": 8, "timezone": "Asia/Ho_Chi_Minh",
        }, headers=headers)
        assert quota_child.status_code == 201, quota_child.text
        quota_student_id = quota_child.json()["data"]["id"]
        second_quota_child = await client.post("/api/v1/students", json={
            "full_name": "Second Quota Child", "grade": 8, "timezone": "Asia/Ho_Chi_Minh",
        }, headers=headers)
        assert second_quota_child.status_code == 201, second_quota_child.text
        second_quota_student_id = second_quota_child.json()["data"]["id"]
        from fastapi import HTTPException
        try:
            await d1_adapter.call("/internal/ai/quota/reserve", {
                "student_id": quota_student_id, "actor_id": other_parent_id,
            })
            raise AssertionError("Other parent reserved Gemini quota")
        except HTTPException as exc:
            assert exc.status_code == 404
        attempts = await asyncio.gather(*[
            d1_adapter.call("/internal/ai/quota/reserve", {
                "student_id": quota_student_id if index % 2 == 0 else second_quota_student_id,
                "actor_id": parent_id,
            }) for index in range(12)
        ])
        assert sum(item["allowed"] for item in attempts) == 10, attempts
        assert sql(f"SELECT used_count FROM gemini_parent_daily_quota WHERE actor_id = '{parent_id}'")[0]["used_count"] == 10
        assert (await client.post(f"/api/v1/students/{second_quota_student_id}/subjects", json={
            "subject_id": math_id,
        }, headers=headers)).status_code == 201
        assert (await client.post(f"/api/v1/students/{second_quota_student_id}/availability", json={
            "weekday": 0, "start_time": "19:00", "end_time": "20:00",
        }, headers=headers)).status_code == 201
        from app.ai.gemini_client import gemini_client
        with patch.object(gemini_client, "configured", return_value=True), \
                patch.object(gemini_client, "generate_json") as gemini_request:
            exhausted_plan = await client.post(
                f"/api/v1/students/{second_quota_student_id}/plans/generate",
                json={"week_start": plan_week.isoformat()}, headers=headers,
            )
            assert exhausted_plan.status_code == 201, exhausted_plan.text
            assert gemini_request.call_count == 0
        assert all(task["ai_status"] == "fallback" for task in exhausted_plan.json()["data"]["tasks"])
        print("Gemini daily quota: ten reservations across two children, cross-parent denied, plan falls back")


if __name__ == "__main__":
    asyncio.run(main())
