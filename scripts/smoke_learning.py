"""Exercise the local learning product over real HTTP using synthetic families.

Run against an isolated local FastAPI → Wrangler → D1 stack with the
local-preview pack already imported. Private fixture keys are used only by this
local verifier; they are never uploaded to the frontend or printed.
"""

import argparse
import asyncio
import json
import sys
import time
import uuid
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

import httpx

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_PACK = ROOT / "document/learning-content/packs/local-v2.json"
REQUIRED_MATH6_FOUNDATION_CODES = {
    "MATH6.SETS",
    "MATH6.COMPARE",
    "MATH6.OPERATIONS",
    "MATH6.POWERS",
    "MATH6.DIVISIBILITY",
    "MATH6.PRIMES",
    "MATH6.GCD_LCM",
    "MATH6.INTEGER_ORDER",
    "MATH6.INTEGER_ADD",
    "MATH6.INTEGER_MULTIPLY",
}


def loopback_origin(value: str) -> str:
    parsed = urlsplit(value)
    if (parsed.scheme != "http" or parsed.hostname not in {"127.0.0.1", "localhost", "::1"}
            or parsed.username or parsed.password or parsed.path not in {"", "/"}
            or parsed.query or parsed.fragment):
        raise argparse.ArgumentTypeError("This verifier only accepts an exact loopback HTTP origin")
    return value.rstrip("/")


def forbidden_fields(value):
    forbidden = {"answer", "answer_key", "answer_json", "grading_json", "rubric", "correct_option_id", "accepted_answers"}
    if isinstance(value, dict):
        return any(key in forbidden or forbidden_fields(item) for key, item in value.items())
    if isinstance(value, list):
        return any(forbidden_fields(item) for item in value)
    return False


def fixture_answer(question: dict, instance: dict):
    """Resolve the private key for the fixed public variant selected by Worker."""
    answer = question["answer"]
    selected = None
    for variant in (question.get("template") or {}).get("variants", []):
        presentation = variant["presentation"]
        if presentation.get("prompt", question["prompt"]) != instance["prompt"]:
            continue
        if "options" in presentation and sorted(presentation["options"], key=lambda row: row["id"]) != sorted(instance.get("options", []), key=lambda row: row["id"]):
            continue
        selected = variant["answer_key"].get("answer", answer)
        break
    if question.get("template"):
        assert selected is not None, "Worker item does not match a prevalidated fixture variant"
        answer = selected
    if question["type"] == "short_answer":
        return "Em đã thực hiện hoạt động theo các bước trong bài, kiểm tra lại kết quả và ghi lại điều cần cải thiện. Em sẽ luyện tập an toàn và nhờ người lớn hỗ trợ khi cần."
    if question["type"] == "short_fill" and isinstance(answer, list):
        return answer[0]
    return answer


async def live_tutor(args, attempt_id: str, actor_id: str):
    """One paid call via the actual Python service; replay must use D1 cache."""
    backend = ROOT / "backend"
    sys.path.insert(0, str(backend))
    from dotenv import load_dotenv
    load_dotenv(backend / ".env")
    from app.ai.gemini_client import gemini_client
    from app.core.config import settings
    from app.schemas.learning import TutorRequest
    from app.services.learning.tutor import tutor_reply
    settings.D1_ADAPTER_URL = args.adapter_origin
    settings.DATA_BACKEND = "d1"
    settings.ENVIRONMENT = "development"
    settings.LEARNING_ENGINE_ENABLED = True
    settings.LEARNING_CONTENT_PREVIEW = True
    settings.LEARNING_TUTOR_ENABLED = True
    assert gemini_client.configured(), "The opt-in live Tutor gate requires a configured SDK/key/model"
    payload = TutorRequest(event_id=uuid.uuid4(), action="explain",
                           message="Giải thích mục tiêu bài này bằng một ví dụ ngắn.")
    reply = await tutor_reply(attempt_id, actor_id, payload)
    assert reply.get("source") == "gemini", "The optional live Tutor gate did not reach Gemini"
    cached = await tutor_reply(attempt_id, actor_id, payload)
    assert cached == reply, "Tutor replay did not reuse the audited response"
    return reply


async def smoke(args):
    raw = json.loads(args.pack.read_text(encoding="utf-8"))
    units = {unit["id"]: unit for unit in raw["units"]}
    math = {uid: unit for uid, unit in units.items() if unit["grade"] == 6 and unit["subject_code"] == "MATH"}
    math_codes = {unit["code"] for unit in math.values()}
    missing_math_foundations = REQUIRED_MATH6_FOUNDATION_CODES - math_codes
    assert not missing_math_foundations, (
        "The local acceptance pack is missing Math 6 foundation units: "
        + ", ".join(sorted(missing_math_foundations))
    )
    activities = [unit for unit in units.values() if unit["grade"] == 6 and unit.get("completion_policy") == "activity_evidence"]
    assert activities, "The pack must contain at least one grade-6 activity unit"
    suffix = uuid.uuid4().hex[:12]
    password = f"Local-learning-{uuid.uuid4().hex[:12]}!"
    checks = 0
    tutor_sources = []
    completed = set()
    visits = []
    children = []
    load_metrics = {}

    async with httpx.AsyncClient(base_url=args.api_origin, timeout=100,
            headers={"Origin": args.frontend_origin}) as client:
        async def request(method, path, *, payload=None, auth=None, expected=200):
            nonlocal checks
            response = await client.request(method, "/api/v1" + path, json=payload, headers=auth)
            if response.status_code != expected:
                # Error bodies may contain supplied credentials; do not print them.
                detail = response.json().get("detail") if response.headers.get("content-type", "").startswith("application/json") else None
                code = detail if isinstance(detail, str) else detail.get("code") if isinstance(detail, dict) else "validation_error"
                raise AssertionError(f"{method} {path}: HTTP {response.status_code}, expected {expected}; code={code}")
            checks += 1
            return response.json().get("data")

        assert (await client.get("/ready")).status_code == 200, "Local stack is not ready"
        parent = await request("POST", "/auth/register", expected=201, payload={"full_name": "Local Learning Smoke Parent",
            "email": f"learning-parent-{suffix}@example.com", "password": password, "role": "parent"})
        parent_auth = {"Authorization": "Bearer " + parent["access_token"]}
        stranger = await request("POST", "/auth/register", expected=201, payload={"full_name": "Local Learning Smoke Other",
            "email": f"learning-other-{suffix}@example.com", "password": password, "role": "parent"})
        stranger_auth = {"Authorization": "Bearer " + stranger["access_token"]}
        status = await request("GET", "/learning/status", auth=parent_auth)
        assert status["enabled"] and status["content_preview"], "Acceptance requires the explicit local preview mode"

        async def family(subject_code, label):
            child = await request("POST", "/students", auth=parent_auth, expected=201,
                                  payload={"full_name": label, "grade": 6})
            children.append(child["id"])
            base = f"/students/{child['id']}"
            subjects = await request("GET", "/subjects?grade=6", auth=parent_auth)
            subject = next(row for row in subjects if row["code"] == subject_code)
            await request("POST", base + "/subjects", auth=parent_auth, expected=201, payload={"subject_id": subject["id"]})
            for weekday in range(7):
                await request("POST", base + "/availability", auth=parent_auth, expected=201,
                              payload={"weekday": weekday, "start_time": "19:00", "end_time": "21:30"})
            email = f"learning-child-{uuid.uuid4().hex[:12]}@example.com"
            await request("POST", base + "/account", auth=parent_auth, expected=201,
                          payload={"email": email, "password": password})
            login = await request("POST", "/auth/login", payload={"email": email, "password": password})
            auth = {"Authorization": "Bearer " + login["access_token"]}
            return child, base, auth

        async def finish(task, child_auth, expect_activity=False, defer_submit=False):
            unit = units[task["learning_unit_id"]]
            task_path = f"/study-tasks/{task['id']}"
            session = await request("GET", task_path + "/learning-session", auth=child_auth)
            assert not forbidden_fields(session), "A session leaked a private grading field"
            assert session["unit"]["status"] == "preview", "Local fixtures must not be labeled human-approved"
            event = {"event_id": str(uuid.uuid4())}
            started = await request("POST", task_path + "/attempts", auth=child_auth, payload=event)
            resumed = await request("POST", task_path + "/attempts", auth=child_auth, payload=event)
            assert started["attempt"]["id"] == resumed["attempt"]["id"]
            attempt_path = "/learning-attempts/" + started["attempt"]["id"]
            fixed = await request("GET", attempt_path, auth=child_auth)
            assert not forbidden_fields(fixed), "An attempt leaked a private grading field"
            fixed_resume = await request("GET", attempt_path, auth=child_auth)
            assert fixed["questions"] == fixed_resume["questions"], "A resumed attempt changed its randomized questions"
            if args.load and 'reads' not in load_metrics:
                async def read_once():
                    started_at=time.perf_counter()
                    value=await request('GET',attempt_path,auth=child_auth)
                    assert value['questions']==fixed['questions'] and not forbidden_fields(value)
                    return (time.perf_counter()-started_at)*1000
                durations=sorted(await asyncio.gather(*(read_once() for _ in range(16))))
                load_metrics['reads']={'requests':16,'concurrency':16,'p95_ms':round(durations[15],2),'errors':0}
            await request("GET", attempt_path, auth=stranger_auth, expected=403)
            await request("GET", attempt_path + "/result", auth=stranger_auth, expected=404)
            await request("POST", task_path + "/complete", auth=child_auth, expected=409,
                          payload={"event_id": str(uuid.uuid4()), "actual_minutes": 30, "confidence_rating": 5, "difficulty_rating": 2})
            await request("POST", attempt_path + "/submit", auth=child_auth, expected=422,
                          payload={"event_id": str(uuid.uuid4())})
            if args.live_tutor and not tutor_sources:
                actor = await request("GET", "/auth/me", auth=child_auth)
                reply = await live_tutor(args, started["attempt"]["id"], actor["id"])
                tutor_sources.append(reply.get("source"))
            attempt = fixed["attempt"]
            blocks = [block["id"] for block in fixed["unit"]["blocks"] if block.get("required", True)]
            saved = await request("PUT", attempt_path + "/checkpoint", auth=child_auth,
                payload={"event_id": str(uuid.uuid4()), "revision": attempt["revision"], "step": "lesson", "completed_blocks": blocks})
            attempt = saved["attempt"]
            fixture_questions = {question["id"]: question for question in unit["questions"]}
            for question in fixed["questions"]:
                assert question["id"] in fixture_questions, "Unknown fixture question in an attempt"
                answer = fixture_answer(fixture_questions[question["id"]], question)
                saved = await request("POST", attempt_path + "/responses", auth=child_auth,
                    payload={"event_id": str(uuid.uuid4()), "revision": attempt["revision"], "question_id": question["id"], "response": answer})
                attempt = saved["attempt"]
            submission = {"event_id": str(uuid.uuid4()), "confidence_rating": 5, "difficulty_rating": 2}
            async def complete():
                started_at=time.perf_counter()
                await request("POST", attempt_path + "/submit", auth=child_auth, payload=submission)
                elapsed=(time.perf_counter()-started_at)*1000
                repeat = await request("POST", attempt_path + "/submit", auth=child_auth, payload=submission)
                assert repeat["idempotent"] is True, "Submission retry was not idempotent"
                result = await request("GET", attempt_path + "/result", auth=child_auth)
                assert result["state"] == "graded"
                if expect_activity:
                    assert result["score"] is None and result["mastery"] is None and result["mastery_status"] == "not_assessed"
                else:
                    assert result["score"] == 100, f"The canonical fixture was not scored correctly for {unit['code']}"
                    allowed={'provisional','needs_review'} if defer_submit else {'provisional'}
                    assert result["mastery_status"] in allowed, "Same-day local tests cannot confirm delayed recall"
                assert all(question.get("explanation") for question in result["questions"]), "Results lack explanatory feedback"
                return elapsed if defer_submit else result
            return complete if defer_submit else await complete()

        try:
            child, base, student_auth = await family("MATH", "Local Learning Math Smoke")
            catalog = await request("GET", "/learning/catalog?student_id=" + child["id"], auth=parent_auth)
            assert {row["id"] for row in catalog["units"]} == set(math), "Isolated D1 does not contain the expected Math 6 pack"
            await request("GET", "/learning/catalog?student_id=" + child["id"], auth=stranger_auth, expected=404)
            week = date(2030, 1, 7)
            for round_index in range(args.max_weeks):
                plan = await request("POST", base + "/plans/generate", auth=parent_auth, expected=201,
                                     payload={"week_start": week.isoformat()})
                assert plan["tasks"], "The configured week produced no learning tasks"
                new = 0
                for task in plan["tasks"]:
                    assert task["completion_policy"] == "assessment_required"
                    uid = task["learning_unit_id"]
                    assert uid in math, "Math-only planner selected a unit from another subject"
                    if uid in completed:
                        continue
                    await finish(task, student_auth)
                    completed.add(uid)
                    new += 1
                visits.append({"week": week.isoformat(), "planned": len(plan["tasks"]), "new_completed": new})
                print(json.dumps({"math6_complete": len(completed), "required": len(math), "week": week.isoformat()}, ensure_ascii=False), flush=True)
                if completed == set(math):
                    break
                assert new, "Planner starved the remaining new units after scheduling only repeated reviews"
                week += timedelta(days=7)
            assert completed == set(math), f"The Math 6 acceptance gate did not complete all {len(math)} pack units"
            today = datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).date().isoformat()
            report = await request("GET", base + f"/learning-report?from={today}&to={today}", auth=parent_auth)
            assert report["summary"]["graded_attempts"] == len(math) and report["summary"]["assessment_average"] == 100
            assert report["objectives"] and all(row["mastery_status"] == "provisional" for row in report["objectives"])
            await request("GET", base + f"/learning-report?from={today}&to={today}", auth=stranger_auth, expected=404)
            activity_unit = activities[0]
            activity_child, activity_base, activity_auth = await family(activity_unit["subject_code"], "Local Learning Activity Smoke")
            activity_plan = await request("POST", activity_base + "/plans/generate", auth=parent_auth, expected=201,
                                          payload={"week_start": "2030-01-07"})
            activity_task = next(task for task in activity_plan["tasks"] if task["completion_policy"] == "activity_evidence")
            await finish(activity_task, activity_auth, expect_activity=True)
            activity_report = await request("GET", activity_base + f"/learning-report?from={today}&to={today}", auth=parent_auth)
            assert activity_report["summary"]["graded_attempts"] == 1 and activity_report["summary"]["assessment_average"] is None
            assert not activity_report["objectives"], "Participation generated academic objective mastery"
            if args.load:
                load_child,load_base,load_auth=await family('MATH','Local Learning Concurrency Smoke')
                subjects=await request('GET','/subjects?grade=6',auth=parent_auth)
                extra_codes=sorted({unit['subject_code'] for unit in units.values() if unit['grade']==6 and unit.get('completion_policy')=='assessment_required' and unit['subject_code']!='MATH'})[:7]
                assert len(extra_codes)==7,'The read/write gate requires eight supported subjects'
                for code in extra_codes:
                    subject=next(row for row in subjects if row['code']==code)
                    await request('POST',load_base+'/subjects',auth=parent_auth,expected=201,payload={'subject_id':subject['id']})
                load_plan=await request('POST',load_base+'/plans/generate',auth=parent_auth,expected=201,payload={'week_start':'2030-01-07'})
                assert len(load_plan['tasks'])>=8,'The isolated planner did not provide eight independent tasks'
                prepared=[]
                for task in load_plan['tasks'][:8]:
                    prepared.append(await finish(task,load_auth,defer_submit=True))
                durations=sorted(await asyncio.gather(*(complete() for complete in prepared)))
                load_metrics['submissions']={'requests':8,'concurrency':8,'distinct_tasks':8,'p95_ms':round(durations[7],2),'errors':0}
                load_report=await request('GET',load_base+f'/learning-report?from={today}&to={today}',auth=parent_auth)
                assert load_report['summary']['graded_attempts']==8,'Concurrent submissions lost a task result'
                retry_task=load_plan['tasks'][0]
                retried=await request('POST',f"/study-tasks/{retry_task['id']}/attempts",auth=load_auth,
                    payload={'event_id':str(uuid.uuid4()),'retry':True})
                skipped=await request('POST',f"/study-tasks/{retry_task['id']}/skip",auth=load_auth,
                    payload={'event_id':str(uuid.uuid4()),'feedback_note':'Bỏ lần luyện lại trong kiểm thử; giữ bài làm đã nộp.'})
                assert skipped['status']=='completed','Abandoning a voluntary retry rewrote the original completed task'
                abandoned=await request('GET',f"/learning-attempts/{retried['attempt']['id']}",auth=load_auth)
                assert abandoned['attempt']['state']=='abandoned','The optional retry was not abandoned'
                load_metrics['abandon_retry']='original_grade_preserved'
            summary = {"passed": True, "transport": "FastAPI HTTP → Wrangler → D1", "checks": checks,
                "math6_units": len(completed), "activity_units": 1, "live_tutor_sources": tutor_sources,
                "weeks": visits, "ownership": "enforced", "private_keys": "not exposed",'local_concurrency':load_metrics}
            print(json.dumps(summary, ensure_ascii=False, indent=2))
            if args.output:
                args.output.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        finally:
            if not args.keep_profiles:
                for child_id in children:
                    await request("DELETE", "/students/" + child_id, auth=parent_auth)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api-origin", type=loopback_origin, default="http://127.0.0.1:8000")
    parser.add_argument("--frontend-origin", type=loopback_origin, default="http://127.0.0.1:5174")
    parser.add_argument("--adapter-origin", type=loopback_origin, default="http://127.0.0.1:8797",
                        help="Isolated local Worker used only by the opt-in live Tutor gate")
    parser.add_argument("--pack", type=Path, default=DEFAULT_PACK)
    parser.add_argument("--live-tutor", action="store_true", help="Require a real Gemini Tutor reply before starting the exit ticket")
    parser.add_argument('--load',action='store_true',help='Measure 16 concurrent reads and eight independent concurrent submissions on synthetic profiles')
    parser.add_argument("--max-weeks", type=int, default=12)
    parser.add_argument("--keep-profiles", action="store_true", help="Retain synthetic profiles for local browser review")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if not 1 <= args.max_weeks <= 52:
        parser.error("--max-weeks must be between 1 and 52")
    # argparse does not run type conversion for all supplied default objects.
    loopback_origin(args.api_origin)
    loopback_origin(args.frontend_origin)
    loopback_origin(args.adapter_origin)
    asyncio.run(smoke(args))


if __name__ == "__main__":
    try:
        main()
    except (AssertionError, httpx.HTTPError) as exc:
        print(f"Learning local smoke failed: {exc}", file=sys.stderr)
        raise SystemExit(1) from None
