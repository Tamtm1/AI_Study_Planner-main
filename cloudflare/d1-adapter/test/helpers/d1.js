import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { randomUUID } from "node:crypto";

// Actual schema/SQL/transactions; no mocked query answers for domain regressions.
export function database() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  const migrations = new URL("../../../../backend/migrations/", import.meta.url);
  for (const file of readdirSync(migrations).filter(name => /^\d{4}.*\.sql$/.test(name)).sort()) {
    sqlite.exec(readFileSync(new URL(file, migrations), "utf8"));
  }
  const db = {
    beforeFirst: null,
    prepare(sql) {
      let args = [];
      const statement = {
        bind(...values) { args = values; return this; },
        async first() {
          const row = sqlite.prepare(sql).get(...args) ?? null;
          if (db.beforeFirst) await db.beforeFirst(sql, row);
          return row;
        },
        async all() { return { results: sqlite.prepare(sql).all(...args), meta: { changes: 0 } }; },
        execute() {
          if (/^\s*SELECT\b/i.test(sql)) return { results: sqlite.prepare(sql).all(...args), meta: { changes: 0 } };
          const before = sqlite.prepare("SELECT total_changes() AS count").get().count;
          if (/\bRETURNING\b/i.test(sql)) {
            const results = sqlite.prepare(sql).all(...args);
            return { results, meta: { changes: sqlite.prepare("SELECT total_changes() AS count").get().count - before } };
          }
          sqlite.prepare(sql).run(...args);
          return { results: [], meta: { changes: sqlite.prepare("SELECT total_changes() AS count").get().count - before } };
        },
        async run() { return statement.execute(); },
      };
      return statement;
    },
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = statements.map(statement => statement.execute());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) { sqlite.exec("ROLLBACK"); throw error; }
    },
  };
  const env = { DB: db, GATEWAY_SECRET: "synthetic-domain-test-secret" };
  return { sqlite, db, env, close: () => sqlite.close() };
}

export function family(sqlite) {
  const ids = Object.fromEntries(["parentUser", "parent", "studentUser", "student", "plan", "task"].map(key => [key, randomUUID()]));
  for (const [id, role] of [[ids.parentUser, "parent"], [ids.studentUser, "student"]]) {
    sqlite.prepare("INSERT INTO users(id,email,hashed_password,full_name,role) VALUES(?,?,?,?,?)")
      .run(id, `${id}@example.invalid`, "synthetic-password-hash", "Domain Test", role);
  }
  sqlite.prepare("INSERT INTO parents(id,user_id) VALUES(?,?)").run(ids.parent, ids.parentUser);
  sqlite.prepare("INSERT INTO students(id,user_id,grade,display_name) VALUES(?,?,6,'Domain Test')").run(ids.student, ids.studentUser);
  sqlite.prepare("INSERT INTO parent_student_links(id,parent_id,student_id) VALUES(?,?,?)").run(randomUUID(), ids.parent, ids.student);
  const topic = sqlite.prepare("SELECT id,subject_id FROM curriculum_topics WHERE grade=6 AND review_status='verified' AND curriculum_variant_id IS NULL LIMIT 1").get();
  ids.topic = topic.id; ids.subject = topic.subject_id;
  sqlite.prepare("INSERT INTO student_subjects(id,student_id,subject_id) VALUES(?,?,?)").run(randomUUID(), ids.student, ids.subject);
  sqlite.prepare("INSERT INTO study_plans(id,student_id,title,status,start_date,end_date,generation_notes) VALUES(?,?,'Domain Plan','active','2030-01-07','2030-01-13','greedy-topics-v6; fixed slots')").run(ids.plan, ids.student);
  sqlite.prepare("INSERT INTO study_tasks(id,study_plan_id,title,subject_id,curriculum_topic_id,scheduled_start,scheduled_end,estimated_minutes) VALUES(?,?,'Domain Task',?,?,'2030-01-07T19:00:00+07:00','2030-01-07T19:30:00+07:00',30)").run(ids.task, ids.plan, ids.subject, ids.topic);
  return ids;
}

export function command(path, payload, env) {
  return new Request(`https://adapter.example${path}`, { method: "POST",
    headers: { "content-type": "application/json", "x-gateway-secret": env.GATEWAY_SECRET },
    body: JSON.stringify(payload) });
}

export function priorReadBarrier(db, count = 2) {
  let readers = 0;
  let release;
  const ready = new Promise(resolve => { release = resolve; });
  db.beforeFirst = async sql => {
    if (!sql.includes("WHERE h.idempotency_key = ?")) return;
    if (++readers === count) release();
    await ready;
  };
}
