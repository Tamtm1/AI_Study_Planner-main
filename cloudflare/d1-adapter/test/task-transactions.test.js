import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { handle } from "../src/index.js";
import { command, database, family, priorReadBarrier } from "./helpers/d1.js";

const completion = ids => ({ task_id: ids.task, actor_id: ids.studentUser, event_id: randomUUID(),
  completed_at: "2030-01-07T19:30:00+07:00", actual_minutes: 30, confidence_rating: 5, difficulty_rating: 3 });

test("concurrent retries record one completion and apply mastery exactly once", async t => {
  const fixture = database(); t.after(fixture.close);
  const { sqlite, db, env } = fixture; const ids = family(sqlite);
  sqlite.prepare("INSERT INTO student_topic_progress(student_id,topic_id,mastery,sessions_count) VALUES(?,?,40,2)").run(ids.student, ids.topic);
  priorReadBarrier(db);
  const payload = completion(ids);
  const responses = await Promise.all([1, 2].map(() => handle(command("/internal/tasks/complete", payload, env), env)));
  assert.deepEqual(responses.map(response => response.status), [200, 200]);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM task_histories WHERE status='completed'").get().count, 1);
  const progress = sqlite.prepare("SELECT mastery,sessions_count FROM student_topic_progress").get();
  assert.equal(progress.sessions_count, 3); assert.equal(progress.mastery, 58);
});

test("different simultaneous completion events have one winner and one progress update", async t => {
  const fixture = database(); t.after(fixture.close);
  const { sqlite, db, env } = fixture; const ids = family(sqlite); priorReadBarrier(db);
  const responses = await Promise.all([1, 2].map(() => handle(command("/internal/tasks/complete", completion(ids), env), env)));
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 409]);
  assert.equal(sqlite.prepare("SELECT sessions_count FROM student_topic_progress").get().sessions_count, 1);
});

test("an event key cannot be reused for a different action", async t => {
  const fixture = database(); t.after(fixture.close); const { sqlite, env } = fixture; const ids = family(sqlite);
  const payload = completion(ids);
  assert.equal((await handle(command("/internal/tasks/complete", payload, env), env)).status, 200);
  assert.equal((await handle(command("/internal/tasks/skip", { ...payload, event_at: payload.completed_at }, env), env)).status, 409);
});

test("elapsed pending tasks become missed once, allow catch-up, and preserve missed history", async t => {
  const fixture = database(); t.after(fixture.close); const { sqlite, env } = fixture; const ids = family(sqlite);
  sqlite.prepare("UPDATE study_tasks SET scheduled_start='2020-01-06T19:00:00+07:00',scheduled_end='2020-01-06T19:30:00+07:00' WHERE id=?").run(ids.task);
  for (let i = 0; i < 2; i++) {
    const response = await handle(command("/internal/tasks/list", { student_id: ids.student, actor_id: ids.studentUser,
      from_date: "2020-01-06", to_date: "2020-01-06" }, env), env);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).tasks[0].status, "missed");
  }
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM task_histories WHERE status='missed'").get().count, 1);
  assert.equal((await handle(command("/internal/tasks/start", {task_id: ids.task, actor_id: ids.studentUser,
    event_id: randomUUID(), event_at: "2030-01-07T19:00:00+07:00"}, env), env)).status, 200);
  assert.equal((await handle(command("/internal/tasks/complete", completion(ids), env), env)).status, 200);
  assert.equal(sqlite.prepare("SELECT sessions_count FROM student_topic_progress").get().sessions_count, 1);
});
