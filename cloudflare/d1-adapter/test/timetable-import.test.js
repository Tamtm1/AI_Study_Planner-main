import { test } from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import worker from "../src/index.js";
import { command, database, family } from "./helpers/d1.js";

for (const mode of ["replace", "merge"]) {
  test(`import 45 slots and image in one atomic batch (${mode})`, async () => {
    const fixture = database();
    try {
      const ids = family(fixture.sqlite);
      fixture.sqlite.prepare(`INSERT INTO school_schedules(id,student_id,weekday,start_time,end_time,subject_name)
        VALUES('old',?,0,'06:00','06:45','Old')`).run(ids.student);
      let batches = 0;
      const batch = fixture.db.batch.bind(fixture.db);
      fixture.db.batch = async queries => { batches++; return batch(queries); };
      const slots = Array.from({ length: 45 }, (_, i) => ({ weekday: Math.floor(i / 9),
        start_time: `${String(7 + i % 9).padStart(2, "0")}:00`, end_time: `${String(7 + i % 9).padStart(2, "0")}:45`, subject_name: "Toán" }));
      const start = performance.now();
      const response = await worker.fetch(command("/internal/schedules/school/import", {
        student_id: ids.student, actor_id: ids.parentUser, mode, slots, image_url: "https://example.invalid/new.png", title: "New",
      }, fixture.env), fixture.env);
      console.log(`local SQL ${mode}: ${(performance.now() - start).toFixed(1)} ms (45 slots, one batch)`);
      assert.equal(response.status, 200);
      assert.equal((await response.json()).count, 45);
      assert.equal(batches, 1);
      assert.equal(fixture.sqlite.prepare("SELECT COUNT(*) n FROM school_schedules WHERE student_id=?").get(ids.student).n, mode === "replace" ? 45 : 46);
      assert.equal(fixture.sqlite.prepare("SELECT title FROM timetable_images WHERE student_id=?").get(ids.student).title, "New");
    } finally { fixture.close(); }
  });
}

test("invalid data and unauthorized parents cannot erase the old timetable", async () => {
  const fixture = database();
  try {
    const ids = family(fixture.sqlite);
    fixture.sqlite.prepare(`INSERT INTO school_schedules(id,student_id,weekday,start_time,end_time,subject_name)
      VALUES('old',?,0,'06:00','06:45','Old')`).run(ids.student);
    for (const [actor_id, slots, expected] of [
      [ids.parentUser, [{ weekday: 7, start_time: "07:00", end_time: "07:45", subject_name: "Toán" }], 400],
      [ids.parentUser, [], 400],
      [ids.studentUser, [{ weekday: 0, start_time: "07:00", end_time: "07:45", subject_name: "Toán" }], 403],
    ]) {
      const response = await worker.fetch(command("/internal/schedules/school/import", {
        student_id: ids.student, actor_id, mode: "replace", slots,
      }, fixture.env), fixture.env);
      assert.equal(response.status, expected);
      assert.equal(fixture.sqlite.prepare("SELECT COUNT(*) n FROM school_schedules WHERE id='old'").get().n, 1);
    }
  } finally { fixture.close(); }
});

test("metadata failure rolls back the timetable replacement", async () => {
  const fixture = database();
  try {
    const ids = family(fixture.sqlite);
    fixture.sqlite.prepare(`INSERT INTO school_schedules(id,student_id,weekday,start_time,end_time,subject_name)
      VALUES('old',?,0,'06:00','06:45','Old')`).run(ids.student);
    fixture.sqlite.exec(`CREATE TRIGGER reject_test_image BEFORE INSERT ON timetable_images
      BEGIN SELECT RAISE(ABORT, 'test metadata failure'); END`);
    const response = await worker.fetch(command("/internal/schedules/school/import", {
      student_id: ids.student, actor_id: ids.parentUser, mode: "replace", image_url: "https://example.invalid/new.png",
      slots: [{ weekday: 0, start_time: "07:00", end_time: "07:45", subject_name: "Toán" }],
    }, fixture.env), fixture.env);
    assert.equal(response.status, 503);
    assert.equal(fixture.sqlite.prepare("SELECT subject_name FROM school_schedules WHERE student_id=?").get(ids.student).subject_name, "Old");
  } finally { fixture.close(); }
});
