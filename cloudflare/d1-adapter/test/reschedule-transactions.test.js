import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import worker from "../src/index.js";
import { command, database, family } from "./helpers/d1.js";

test("moving a session is idempotent and records a single parent event", async () => {
  const fixture = database();
  try {
    const ids = family(fixture.sqlite);
    const revision = fixture.sqlite.prepare("SELECT planner_revision FROM students WHERE id=?").get(ids.student).planner_revision;
    const payload = { task_id: ids.task, actor_id: ids.parentUser, event_id: randomUUID(), input_revision: revision,
      scheduled_start: "2030-01-07T20:00:00+07:00", scheduled_end: "2030-01-07T20:30:00+07:00" };
    const first = await worker.fetch(command("/internal/tasks/reschedule", payload, fixture.env), fixture.env);
    const retry = await worker.fetch(command("/internal/tasks/reschedule", payload, fixture.env), fixture.env);
    assert.equal(first.status, 200);
    assert.equal(retry.status, 200);
    assert.equal((await retry.json()).idempotent, true);
    assert.equal(fixture.sqlite.prepare("SELECT COUNT(*) AS n FROM task_histories WHERE status='rescheduled'").get().n, 1);
    assert.equal(fixture.sqlite.prepare("SELECT scheduled_start FROM study_tasks WHERE id=?").get(ids.task).scheduled_start, payload.scheduled_start);
  } finally { fixture.close(); }
});

test("a student starting after the parent preview prevents the move", async () => {
  const fixture = database();
  try {
    const ids = family(fixture.sqlite);
    const revision = fixture.sqlite.prepare("SELECT planner_revision FROM students WHERE id=?").get(ids.student).planner_revision;
    fixture.sqlite.prepare("UPDATE study_tasks SET status='in_progress' WHERE id=?").run(ids.task);
    const payload = { task_id: ids.task, actor_id: ids.parentUser, event_id: randomUUID(), input_revision: revision,
      scheduled_start: "2030-01-07T20:00:00+07:00", scheduled_end: "2030-01-07T20:30:00+07:00" };
    assert.equal((await worker.fetch(command("/internal/tasks/reschedule", payload, fixture.env), fixture.env)).status, 409);
    const task = fixture.sqlite.prepare("SELECT status,scheduled_start FROM study_tasks WHERE id=?").get(ids.task);
    assert.equal(task.status, "in_progress");
    assert.equal(task.scheduled_start, "2030-01-07T19:00:00+07:00");
  } finally { fixture.close(); }
});

test("moving onto another session rolls back both task and history", async () => {
  const fixture = database();
  try {
    const ids = family(fixture.sqlite);
    fixture.sqlite.prepare(`INSERT INTO study_tasks(id,study_plan_id,title,subject_id,curriculum_topic_id,scheduled_start,scheduled_end,estimated_minutes)
      VALUES(?,?,'Fixed',?,?,'2030-01-07T20:00:00+07:00','2030-01-07T20:30:00+07:00',30)`)
      .run(randomUUID(), ids.plan, ids.subject, ids.topic);
    const revision = fixture.sqlite.prepare("SELECT planner_revision FROM students WHERE id=?").get(ids.student).planner_revision;
    const payload = { task_id: ids.task, actor_id: ids.parentUser, event_id: randomUUID(), input_revision: revision,
      scheduled_start: "2030-01-07T20:00:00+07:00", scheduled_end: "2030-01-07T20:30:00+07:00" };
    assert.equal((await worker.fetch(command("/internal/tasks/reschedule", payload, fixture.env), fixture.env)).status, 409);
    assert.equal(fixture.sqlite.prepare("SELECT scheduled_start FROM study_tasks WHERE id=?").get(ids.task).scheduled_start, "2030-01-07T19:00:00+07:00");
    assert.equal(fixture.sqlite.prepare("SELECT COUNT(*) AS n FROM task_histories").get().n, 0);
  } finally { fixture.close(); }
});

test("only the linked parent can move or read move context", async () => {
  const fixture = database();
  try {
    const ids = family(fixture.sqlite);
    for (const actor_id of [ids.studentUser, randomUUID()]) {
      const response = await worker.fetch(command("/internal/tasks/context", { task_id: ids.task, actor_id }, fixture.env), fixture.env);
      assert.equal(response.status, 404);
    }
  } finally { fixture.close(); }
});
