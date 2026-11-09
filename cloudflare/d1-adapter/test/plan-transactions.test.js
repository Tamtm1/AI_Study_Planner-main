import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { handle } from "../src/index.js";
import { command, database, family } from "./helpers/d1.js";

function regeneration(sqlite, ids) {
  return { generation_key: randomUUID(), command_token: randomUUID(), expected_generation_key: null,
    plan: { id: ids.plan, student_id: ids.student, actor_id: ids.parentUser, title: "Regenerated",
      week_start: "2030-01-07", week_end: "2030-01-13", generation_notes: "greedy-topics-v6; fixed slots",
      input_revision: sqlite.prepare("SELECT planner_revision FROM students WHERE id=?").get(ids.student).planner_revision,
      goal_summary: { source: "goal", target_minutes: 30, scheduled_minutes: 30, shortfall_minutes: 0, shortfall_reason: null, subjects: [] } },
    tasks: [{ id: randomUUID(), subject_id: ids.subject, topic_id: ids.topic, title: "Replacement",
      method: "practice_questions", description: "Practice a short example.", ai_reason: "Practice this topic.", ai_status: "fallback",
      scheduled_start: "2030-01-07T19:00:00+07:00", scheduled_end: "2030-01-07T19:30:00+07:00",
      planned_minutes: 30, priority: 3, reason_code: "CURRICULUM_ORDER" }] };
}

test("starting a task after the snapshot rejects stale regeneration without changing either task", async t => {
  const fixture = database(); t.after(fixture.close); const { sqlite, env } = fixture; const ids = family(sqlite);
  const payload = regeneration(sqlite, ids);
  sqlite.prepare("UPDATE study_tasks SET status='in_progress' WHERE id=?").run(ids.task);
  const response = await handle(command("/internal/plans/regenerate", payload, env), env);
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error, "planner_inputs_changed");
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM study_tasks").get().count, 1);
  assert.equal(sqlite.prepare("SELECT status FROM study_tasks WHERE id=?").get(ids.task).status, "in_progress");
  assert.equal(sqlite.prepare("SELECT last_generation_key FROM study_plans").get().last_generation_key, null);
});

test("a changed daily limit rejects the old snapshot", async t => {
  const fixture = database(); t.after(fixture.close); const { sqlite, env } = fixture; const ids = family(sqlite);
  const payload = regeneration(sqlite, ids);
  sqlite.prepare("INSERT INTO student_settings(student_id,max_daily_minutes) VALUES(?,60)").run(ids.student);
  assert.equal((await handle(command("/internal/plans/regenerate", payload, env), env)).status, 409);
  assert.equal(sqlite.prepare("SELECT id FROM study_tasks").get().id, ids.task);
});

test("fresh regeneration replaces pending work and retry is idempotent", async t => {
  const fixture = database(); t.after(fixture.close); const { sqlite, env } = fixture; const ids = family(sqlite);
  const payload = regeneration(sqlite, ids);
  for (let i = 0; i < 2; i++) assert.equal((await handle(command("/internal/plans/regenerate", payload, env), env)).status, 200);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM study_tasks").get().count, 1);
  assert.equal(sqlite.prepare("SELECT id FROM study_tasks").get().id, payload.tasks[0].id);
});

test("D1 overlap guard rolls back all writes even if submitted revision is current", async t => {
  const fixture = database(); t.after(fixture.close); const { sqlite, env } = fixture; const ids = family(sqlite);
  sqlite.prepare("UPDATE study_tasks SET status='in_progress' WHERE id=?").run(ids.task);
  const payload = regeneration(sqlite, ids);
  const response = await handle(command("/internal/plans/regenerate", payload, env), env);
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error, "task_schedule_conflict");
  assert.equal(sqlite.prepare("SELECT last_generation_key FROM study_plans").get().last_generation_key, null);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM study_tasks").get().count, 1);
});
