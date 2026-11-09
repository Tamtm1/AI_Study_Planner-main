"""Exercise a running FastAPI deployment over HTTP using synthetic test accounts.

Explicit --allow-test-writes is required: this creates test profiles and tasks,
then archives the profile. It never needs gateway credentials or arbitrary SQL.
Use local/Compose first, then the explicitly approved staging/production URL.
"""

import argparse
import asyncio
import uuid
from datetime import datetime, timedelta
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

import httpx


async def smoke(api_origin, frontend_origin, expected_ai):
    suffix = uuid.uuid4().hex[:12]
    origin = api_origin.rstrip("/")
    async with httpx.AsyncClient(base_url=origin, timeout=70,
            headers={"Origin": frontend_origin}) as client:
        async def call(method, path, *, headers=None, data=None, status=200):
            response = await client.request(method, "/api/v1" + path, headers=headers, json=data)
            assert response.status_code == status, f"{method} {path}: unexpected HTTP {response.status_code}"
            return response.json().get("data")

        assert (await client.get("/ready")).status_code == 200, "Deployment is not ready"
        parent = await call("POST", "/auth/register", status=201, data={
            "full_name": "HTTP smoke parent", "email": f"http-parent-{suffix}@example.com",
            "password": "HTTP-smoke-1234!", "role": "parent",
        })
        headers = {"Authorization": "Bearer " + parent["access_token"]}
        assert client.cookies.get("study_planner_refresh"), "Refresh cookie is missing"
        refreshed = await call("POST", "/auth/refresh")
        headers = {"Authorization": "Bearer " + refreshed["access_token"]}
        child = await call("POST", "/students", headers=headers, status=201,
                           data={"full_name": "HTTP smoke child", "grade": 8})
        base = f"/students/{child['id']}"
        subjects = await call("GET", "/subjects?grade=8", headers=headers)
        math_id = next(subject["id"] for subject in subjects if subject["code"] == "MATH")
        await call("POST", base + "/subjects", headers=headers, status=201, data={"subject_id": math_id})
        for weekday in (0, 2):
            await call("POST", base + "/availability", headers=headers, status=201,
                       data={"weekday": weekday, "start_time": "18:00", "end_time": "20:00"})
        now = datetime.now(ZoneInfo("Asia/Ho_Chi_Minh"))
        monday = now.date() + timedelta(days=7 - now.weekday())
        goal = await call("POST", base + "/goals", headers=headers, status=201,
            data={"title": "HTTP smoke weekly goal", "priority": "high", "weekly_hours_target": 7})
        for state, target in (("completed", 300), ("active", 420), ("cancelled", 300), ("active", 420)):
            changed = await call("PATCH", base + f"/goals/{goal['id']}/status", headers=headers,
                                 data={"status": state})
            assert changed["status"] == state
            goal_preview = await call("GET", base + f"/plans/preview?week_start={monday}", headers=headers)
            assert goal_preview["weekly_target_minutes"] == target, "Inactive goal still influences planning"
        await call("PATCH", base + f"/goals/{goal['id']}/status", headers=headers,
                   data={"status": "archived"}, status=422)
        await call("GET", base + f"/dashboard?week_start={monday + timedelta(days=1)}", headers=headers, status=422)
        preview = await call("GET", base + f"/plans/preview?week_start={monday}", headers=headers)
        assert preview["total_slots"] > 0, "Configured availability produced no slots"
        plan = await call("POST", base + "/plans/generate", headers=headers, status=201,
                          data={"week_start": str(monday)})
        assert plan["tasks"]
        statuses = {task["ai_status"] for task in plan["tasks"]}
        assert statuses <= {"generated", "fallback"}
        if expected_ai != "either":
            assert statuses == {expected_ai}, "Unexpected Gemini/fallback result"
        student_email = f"http-child-{suffix}@example.com"
        await call("POST", base + "/account", headers=headers, status=201,
                   data={"email": student_email, "password": "HTTP-smoke-1234!"})
        account = await call("GET", base + "/account", headers=headers)
        assert account["email"] == student_email
        async with httpx.AsyncClient(base_url=origin, timeout=70,
                                    headers={"Origin": frontend_origin}) as unrelated:
            registration = await unrelated.post("/api/v1/auth/register", json={
                "full_name": "HTTP smoke unrelated parent",
                "email": f"http-other-{suffix}@example.com",
                "password": "HTTP-smoke-1234!", "role": "parent",
            })
            assert registration.status_code == 201
            unrelated_headers = {"Authorization": "Bearer " + registration.json()["data"]["access_token"]}
            assert (await unrelated.get("/api/v1" + base + "/account", headers=unrelated_headers)).status_code == 404
            rejected = await unrelated.post("/api/v1" + base + "/account/reset-password",
                headers=unrelated_headers, json={"password": "Not-allowed-1234!"})
            assert rejected.status_code == 404
            assert (await unrelated.get("/api/v1" + base + f"/dashboard?week_start={monday}", headers=unrelated_headers)).status_code == 404
            goal_denied = await unrelated.patch("/api/v1" + base + f"/goals/{goal['id']}/status",
                headers=unrelated_headers, json={"status": "completed"})
            assert goal_denied.status_code == 404
            await unrelated.post("/api/v1/auth/logout")
        # A separate cookie jar ensures student and parent sessions cannot mix.
        async with httpx.AsyncClient(base_url=origin, timeout=70,
                                    headers={"Origin": frontend_origin}) as student_client:
            login = await student_client.post("/api/v1/auth/login", json={
                "email": student_email, "password": "HTTP-smoke-1234!",
            })
            assert login.status_code == 200
            student_headers = {"Authorization": "Bearer " + login.json()["data"]["access_token"]}
            tasks = await student_client.get("/api/v1" + base + f"/tasks?from={monday}&to={monday + timedelta(days=6)}", headers=student_headers)
            assert tasks.status_code == 200 and tasks.json()["data"], "Student cannot read planned tasks"
            task_id = plan["tasks"][0]["id"]
            started = await student_client.post(f"/api/v1/study-tasks/{task_id}/start", headers=student_headers,
                                                json={"event_id": str(uuid.uuid4())})
            assert started.status_code == 200
            result = await student_client.post(f"/api/v1/study-tasks/{task_id}/complete", headers=student_headers,
                json={"event_id": str(uuid.uuid4()), "actual_minutes": 30,
                      "difficulty_rating": 3, "confidence_rating": 4})
            assert result.status_code == 200 and result.json()["data"]["status"] == "completed"
            skipped = await student_client.post(f"/api/v1/study-tasks/{plan['tasks'][1]['id']}/skip",
                headers=student_headers, json={"event_id": str(uuid.uuid4())})
            assert skipped.status_code == 200
            goal_denied = await student_client.patch("/api/v1" + base + f"/goals/{goal['id']}/status",
                headers=student_headers, json={"status": "completed"})
            assert goal_denied.status_code == 403
            # Account recovery belongs only to the linked parent and revokes refresh sessions.
            assert (await student_client.get("/api/v1" + base + "/account", headers=student_headers)).status_code == 403
            denied = await student_client.post("/api/v1" + base + "/account/reset-password",
                headers=student_headers, json={"password": "Reset-smoke-1234!"})
            assert denied.status_code == 403
            await call("POST", base + "/account/reset-password", headers=headers,
                       data={"password": "Reset-smoke-1234!"})
            assert (await student_client.post("/api/v1/auth/refresh")).status_code == 401
            old_password = await student_client.post("/api/v1/auth/login", json={
                "email": student_email, "password": "HTTP-smoke-1234!",
            })
            assert old_password.status_code == 401
            new_password = await student_client.post("/api/v1/auth/login", json={
                "email": student_email, "password": "Reset-smoke-1234!",
            })
            assert new_password.status_code == 200
            assert (await student_client.post("/api/v1/auth/logout")).status_code == 200
        progress = await call("GET", base + "/progress/topics", headers=headers)
        assert any(topic["sessions_count"] == 1 for topic in progress), "Parent cannot see the completion"
        report = await call("GET", base + f"/dashboard?week_start={monday}", headers=headers)
        assert report["week_start"] == str(monday)
        assert report["week"]["total_tasks"] == len(plan["tasks"])
        assert report["week"]["completed_tasks"] == report["week"]["skipped_tasks"] == 1
        assert report["week"]["planned_minutes"] == sum(task["planned_minutes"] for task in plan["tasks"])
        assert report["week"]["actual_minutes"] == 30
        assert report["week"]["completion_rate"] < 100, "Skipping a session inflated completion"
        assert len(report["daily"]) == 7 and sum(day["actual_minutes"] for day in report["daily"]) == 30
        assert sum(day["planned_minutes"] for day in report["daily"]) == report["week"]["planned_minutes"]
        assert report["recent_activity"][0]["id"] == task_id, "Selected-week feedback is missing"
        overview = await call("GET", base + f"/progress?week_start={monday}", headers=headers)
        assert overview["actual_minutes"] == 30
        empty_report = await call("GET", base + f"/dashboard?week_start={monday - timedelta(days=7)}", headers=headers)
        assert empty_report["week"]["total_tasks"] == 0 and not empty_report["recent_activity"]
        await call("POST", f"/study-plans/{plan['id']}/archive", headers=headers)
        archived = await call("GET", base + f"/dashboard?week_start={monday}", headers=headers)
        assert archived["week"]["completed_tasks"] == archived["week"]["skipped_tasks"] == 1
        assert archived["week"]["total_tasks"] == 2 and archived["week"]["completion_rate"] == 50
        assert archived["week"]["actual_minutes"] == 30 and archived["recent_activity"][0]["id"] == task_id
        await call("DELETE", base, headers=headers)
        await call("POST", "/auth/logout")
        print(f"HTTP smoke passed: cookie refresh/logout; goal lifecycle → plan ({','.join(sorted(statuses))}) → complete/skip → weekly/daily reports → password reset → archive; ownership enforced.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api-origin", default="http://127.0.0.1:8000")
    parser.add_argument("--frontend-origin", default="http://127.0.0.1:5173")
    parser.add_argument("--expect-ai", choices=["either", "generated", "fallback"], default="either")
    parser.add_argument("--allow-test-writes", action="store_true")
    args = parser.parse_args()
    if not args.allow_test_writes:
        parser.error("Pass --allow-test-writes to create synthetic accounts on this deployment")
    for value in (args.api_origin, args.frontend_origin):
        parsed = urlsplit(value)
        if parsed.scheme not in {"http", "https"} or not parsed.hostname or parsed.username or parsed.path not in {"", "/"}:
            parser.error("Use an exact HTTP(S) origin without credentials or a path")
    asyncio.run(smoke(args.api_origin, args.frontend_origin, args.expect_ai))


if __name__ == "__main__":
    main()
