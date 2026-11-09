import { input, json } from "./http.js";
import { markOverdue } from "./overdue.js";

const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const kinds = {
  school: { table: "school_schedules", columns: ["weekday", "start_time", "end_time", "subject_name", "subject_id"] },
  extra: { table: "extra_classes", columns: ["day_of_week", "start_time", "end_time", "subject_name", "subject_id"] },
  availability: { table: "available_times", columns: ["weekday", "start_time", "end_time"] },
  blocked: { table: "blocked_times", columns: ["weekday", "start_time", "end_time", "label"] },
};
const validTime = (value) => typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

async function canAccess(env, studentId, actorId, write = false) {
  const row = await env.DB.prepare(`SELECT 1 FROM students s WHERE s.id = ? AND s.archived_at IS NULL AND
    (${write ? "0" : "s.user_id = ?"} OR EXISTS (SELECT 1 FROM parent_student_links l
    JOIN parents p ON p.id = l.parent_id WHERE l.student_id = s.id AND p.user_id = ?)) LIMIT 1`)
    .bind(...(write ? [studentId, actorId] : [studentId, actorId, actorId])).first();
  return !!row;
}

function validSlot(p, kind) {
  if (!Number.isInteger(p?.weekday) || p.weekday < 0 || p.weekday > 6 ||
      !validTime(p.start_time) || !validTime(p.end_time) || p.start_time >= p.end_time) return false;
  if ((kind === "school" || kind === "extra") &&
      (typeof p.subject_name !== "string" || !p.subject_name.trim() || p.subject_name.length > 255)) return false;
  if (kind === "blocked" && (typeof p.label !== "string" || !p.label.trim() || p.label.length > 255)) return false;
  return true;
}

function values(kind, p) {
  const base = { weekday: p.weekday, day_of_week: days[p.weekday], start_time: p.start_time, end_time: p.end_time,
    subject_name: p.subject_name?.trim() ?? null, subject_id: p.subject_id ?? null, label: p.label?.trim() ?? null };
  return kinds[kind].columns.map((column) => base[column]);
}

function readSlot(kind, row) {
  return {
    id: row.id, student_id: row.student_id,
    weekday: kind === "extra" ? days.indexOf(row.day_of_week) : row.weekday,
    start_time: row.start_time, end_time: row.end_time,
    ...(kind === "school" || kind === "extra" ? { subject_name: row.subject_name, subject_id: row.subject_id ?? null } : {}),
    ...(kind === "blocked" ? { label: row.label } : {}),
  };
}

async function subjectMatchesGrade(env, studentId, subjectId) {
  if (!subjectId) return true;
  const row = await env.DB.prepare(`SELECT 1 FROM students s JOIN subjects sub ON sub.grade = s.grade
    WHERE s.id = ? AND sub.id = ? AND sub.is_active = 1`).bind(studentId, subjectId).first();
  return !!row;
}

export async function handleScheduleCommand(request, env, path) {
  if (request.method !== "POST") return null;
  if (!path.startsWith("/internal/schedules/") && !path.startsWith("/internal/settings/") && path !== "/internal/planner/inputs") return null;
  const p = await input(request);
  if (path === "/internal/planner/inputs") {
    if (!p?.student_id || !p?.actor_id || !/^\d{4}-\d{2}-\d{2}$/.test(p.week_start ?? "") ||
        !/^\d{4}-\d{2}-\d{2}$/.test(p.week_end ?? "")) return json({ error: "invalid_input" }, 400);
    const student = await env.DB.prepare(`SELECT s.id, s.grade, s.timezone FROM students s
      WHERE s.id = ? AND s.archived_at IS NULL AND (s.user_id = ? OR EXISTS
      (SELECT 1 FROM parent_student_links l JOIN parents parent ON parent.id = l.parent_id
      WHERE l.student_id = s.id AND parent.user_id = ?))`)
      .bind(p.student_id, p.actor_id, p.actor_id).first();
    if (!student) return json({ error: "not_found" }, 404);
    await markOverdue(env, student.id);
    const regeneratePlanId = p.regenerate_plan_id ?? null;
    const rescheduleTaskId = p.reschedule_task_id ?? null;
    if (rescheduleTaskId !== null) {
      const task = await env.DB.prepare(`SELECT 1 FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id
        WHERE t.id = ? AND sp.student_id = ? AND sp.status = 'active' AND t.status IN ('pending', 'missed')`)
        .bind(rescheduleTaskId, p.student_id).first();
      if (!task) return json({ error: "task_state_conflict" }, 409);
    }
    if (regeneratePlanId !== null) {
      if (typeof regeneratePlanId !== "string") return json({ error: "invalid_input" }, 400);
      const plan = await env.DB.prepare(`SELECT id FROM study_plans WHERE id = ? AND student_id = ?
        AND status = 'active' AND start_date = ?`).bind(regeneratePlanId, p.student_id, p.week_start).first();
      if (!plan) return json({ error: "plan_not_current" }, 409);
    }
    const queries = [
      env.DB.prepare("SELECT id, grade, timezone, planner_revision FROM students WHERE id = ?").bind(p.student_id),
      env.DB.prepare("SELECT * FROM student_settings WHERE student_id = ?").bind(p.student_id),
      env.DB.prepare("SELECT weekday, start_time, end_time FROM school_schedules WHERE student_id = ?").bind(p.student_id),
      env.DB.prepare("SELECT day_of_week, start_time, end_time, subject_id FROM extra_classes WHERE student_id = ? AND is_active = 1").bind(p.student_id),
      env.DB.prepare("SELECT weekday, start_time, end_time FROM available_times WHERE student_id = ?").bind(p.student_id),
      env.DB.prepare("SELECT weekday, start_time, end_time FROM blocked_times WHERE student_id = ?").bind(p.student_id),
      env.DB.prepare(`SELECT t.scheduled_start, t.scheduled_end, t.subject_id,
        t.learning_unit_id,t.task_type FROM study_tasks t
        JOIN study_plans sp ON sp.id = t.study_plan_id WHERE sp.student_id = ?
        AND (sp.status IN ('active', 'completed') OR (sp.status = 'archived' AND t.status = 'completed'))
        AND sp.start_date < ? AND sp.end_date >= ?
        AND t.status IN ('pending', 'in_progress', 'completed')
        AND (? IS NULL OR sp.id != ? OR t.status != 'pending') AND (? IS NULL OR t.id != ?)`)
        .bind(p.student_id, p.week_end, p.week_start, regeneratePlanId, regeneratePlanId, rescheduleTaskId, rescheduleTaskId),
      env.DB.prepare(`SELECT ss.subject_id, sub.code, sub.name, ss.strength_level, ss.target_level,
        ss.is_weak_subject, ss.is_goal_subject, ss.priority_override, ss.curriculum_variant_id
        FROM student_subjects ss JOIN subjects sub ON sub.id = ss.subject_id
        WHERE ss.student_id = ? AND sub.grade = (SELECT grade FROM students WHERE id = ?) ORDER BY sub.name, ss.subject_id`)
        .bind(p.student_id, p.student_id),
      env.DB.prepare(`SELECT id, subject_id, title, priority, target_date, weekly_hours_target FROM goals
        WHERE student_id = ? AND status = 'active' ORDER BY target_date, id`).bind(p.student_id),
      env.DB.prepare(`SELECT ct.id, ct.subject_id, ct.title, ct.learning_objective, ct.estimated_minutes,
        ct.order_index, ct.curriculum_version, tp.mastery, tp.sessions_count, tp.last_studied_at, tp.next_review_at,
        tp.last_confidence, tp.last_difficulty
        FROM curriculum_topics ct LEFT JOIN student_topic_progress tp
          ON tp.student_id = ? AND tp.topic_id = ct.id
        WHERE ct.grade = (SELECT grade FROM students WHERE id = ?) AND ct.review_status = 'verified'
          AND EXISTS (SELECT 1 FROM student_subjects ss WHERE ss.student_id = ? AND ss.subject_id = ct.subject_id
            AND (ct.curriculum_variant_id IS NULL OR ct.curriculum_variant_id = ss.curriculum_variant_id))
        ORDER BY ct.subject_id, ct.order_index, ct.id`).bind(p.student_id, p.student_id, p.student_id),
    ];
    const [profile, settings, school, extra, availability, blocked, tasks, subjects, goals, topics] = await env.DB.batch(queries);
    return json({ student: profile.results[0], input_revision: profile.results[0].planner_revision,
      settings: settings.results[0] ?? null, school: school.results,
      extra: extra.results.map((row) => ({ ...row, weekday: days.indexOf(row.day_of_week) })),
      availability: availability.results, blocked: blocked.results, fixed_tasks: tasks.results,
      subjects: subjects.results, goals: goals.results, topics: topics.results });
  }
  if (path.startsWith("/internal/settings/")) {
    if (!p?.student_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
    const write = path.endsWith("/put");
    if (!await canAccess(env, p.student_id, p.actor_id, write)) return json({ error: "forbidden" }, 403);
    if (path === "/internal/settings/get") {
      const row = await env.DB.prepare("SELECT * FROM student_settings WHERE student_id = ?").bind(p.student_id).first();
      return json(row ?? { student_id: p.student_id, sleep_start: "22:00", sleep_end: "06:30",
        max_daily_minutes: 120, session_minutes: 30, break_minutes: 10,
        max_continuous_minutes: 60, minimum_session_minutes: 15,
        max_daily_sessions: 3, max_new_units_per_subject_per_day: 1 });
    }
    if (path === "/internal/settings/put") {
      p.max_daily_sessions ??= 3;
      p.max_new_units_per_subject_per_day ??= 1;
      if (!validTime(p.sleep_start) || !validTime(p.sleep_end) ||
          !Number.isInteger(p.max_daily_sessions) || p.max_daily_sessions < 1 || p.max_daily_sessions > 8 ||
          !Number.isInteger(p.max_new_units_per_subject_per_day) || p.max_new_units_per_subject_per_day < 1 || p.max_new_units_per_subject_per_day > 3 ||
          ![p.max_daily_minutes, p.session_minutes, p.break_minutes, p.max_continuous_minutes, p.minimum_session_minutes].every(Number.isInteger) ||
          p.minimum_session_minutes > p.session_minutes || p.session_minutes > p.max_continuous_minutes ||
          p.session_minutes > p.max_daily_minutes) return json({ error: "invalid_input" }, 400);
      await env.DB.prepare(`INSERT INTO student_settings (student_id, sleep_start, sleep_end,
        max_daily_minutes, session_minutes, break_minutes, max_continuous_minutes, minimum_session_minutes,
        max_daily_sessions, max_new_units_per_subject_per_day)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(student_id) DO UPDATE SET sleep_start = excluded.sleep_start, sleep_end = excluded.sleep_end,
        max_daily_minutes = excluded.max_daily_minutes, session_minutes = excluded.session_minutes,
        break_minutes = excluded.break_minutes, max_continuous_minutes = excluded.max_continuous_minutes,
        minimum_session_minutes = excluded.minimum_session_minutes,
        max_daily_sessions = excluded.max_daily_sessions,
        max_new_units_per_subject_per_day = excluded.max_new_units_per_subject_per_day,
        updated_at = datetime('now')`)
        .bind(p.student_id, p.sleep_start, p.sleep_end, p.max_daily_minutes, p.session_minutes,
          p.break_minutes, p.max_continuous_minutes, p.minimum_session_minutes,
          p.max_daily_sessions,p.max_new_units_per_subject_per_day).run();
      return json({ student_id: p.student_id });
    }
    return null;
  }
  if (path === "/internal/schedules/timetable/image") {
    if (!p?.student_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
    const write = request.method === "POST" && !!p.image_url;
    if (!await canAccess(env, p.student_id, p.actor_id, write)) return json({ error: "forbidden" }, 403);
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS timetable_images (
      student_id TEXT PRIMARY KEY,
      image_url TEXT NOT NULL,
      public_id TEXT,
      title TEXT,
      school_year TEXT,
      class_name TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`).run();
    if (write) {
      await env.DB.prepare(`INSERT INTO timetable_images (student_id, image_url, public_id, title, school_year, class_name, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(student_id) DO UPDATE SET
          image_url = excluded.image_url,
          public_id = excluded.public_id,
          title = excluded.title,
          school_year = excluded.school_year,
          class_name = excluded.class_name,
          updated_at = datetime('now')`)
        .bind(p.student_id, p.image_url, p.public_id ?? null, p.title ?? null, p.school_year ?? null, p.class_name ?? null).run();
      return json({ success: true, image_url: p.image_url });
    } else {
      const row = await env.DB.prepare("SELECT * FROM timetable_images WHERE student_id = ?").bind(p.student_id).first();
      return json(row ?? null);
    }
  }
  const segments = path.split("/");
  const kind = segments[3];
  const action = segments[4];
  const config = kinds[kind];
  if (!config || !["list", "create", "update", "delete", "replace_all", "import", "clear"].includes(action)) return null;
  if (action === "import" && (kind !== "school" || !["replace", "merge"].includes(p?.mode))) {
    return json({ error: "invalid_input" }, 400);
  }
  if (!p?.student_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
  if (!await canAccess(env, p.student_id, p.actor_id, action !== "list")) return json({ error: "forbidden" }, 403);
  if (action === "list") {
    const rows = await env.DB.prepare(`SELECT * FROM ${config.table} WHERE student_id = ? ${kind === "extra" ? "AND is_active = 1" : ""}`)
      .bind(p.student_id).all();
    const slots = rows.results.map((row) => readSlot(kind, row));
    slots.sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time) || a.id.localeCompare(b.id));
    return json({ slots });
  }
  if (action === "delete") {
    if (!p.id) return json({ error: "invalid_input" }, 400);
    const result = await env.DB.prepare(`DELETE FROM ${config.table} WHERE id = ? AND student_id = ?`)
      .bind(p.id, p.student_id).run();
    return result.meta.changes ? json({ id: p.id }) : json({ error: "not_found" }, 404);
  }
  if (action === "clear") {
    await env.DB.prepare(`DELETE FROM ${config.table} WHERE student_id = ?`).bind(p.student_id).run();
    return json({ success: true });
  }
  if (action === "replace_all" || action === "import") {
    if (!Array.isArray(p.slots)) return json({ error: "invalid_input" }, 400);
    if (action === "import" && (!p.slots.length ||
        ["image_url", "public_id", "title", "school_year", "class_name"].some(key => p[key] != null && typeof p[key] !== "string"))) {
      return json({ error: "invalid_input" }, 400);
    }
    for (const slot of p.slots) {
      if (!validSlot(slot, kind) || !await subjectMatchesGrade(env, p.student_id, slot.subject_id)) {
        return json({ error: "invalid_input" }, 400);
      }
    }
    const queries = [];
    if (action === "replace_all" || p.mode === "replace") {
      queries.push(env.DB.prepare(`DELETE FROM ${config.table} WHERE student_id = ?`).bind(p.student_id));
    }
    const cols = ["id", "student_id", ...config.columns];
    for (const slot of p.slots) {
      const slotId = (action === "replace_all" && slot.id) || crypto.randomUUID();
      queries.push(
        env.DB.prepare(`INSERT INTO ${config.table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`)
          .bind(slotId, p.student_id, ...values(kind, slot))
      );
    }
    if (action === "import" && p.image_url) {
      queries.push(env.DB.prepare(`INSERT INTO timetable_images
        (student_id, image_url, public_id, title, school_year, class_name, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(student_id) DO UPDATE SET image_url = excluded.image_url,
          public_id = excluded.public_id, title = excluded.title, school_year = excluded.school_year,
          class_name = excluded.class_name, updated_at = datetime('now')`)
        .bind(p.student_id, p.image_url, p.public_id ?? null, p.title ?? null, p.school_year ?? null, p.class_name ?? null));
    }
    await env.DB.batch(queries);
    return json({ success: true, count: p.slots.length });
  }
  if (!validSlot(p, kind) || !await subjectMatchesGrade(env, p.student_id, p.subject_id)) return json({ error: "invalid_input" }, 400);
  if (action === "create") {
    if (!p.id) return json({ error: "invalid_input" }, 400);
    const cols = ["id", "student_id", ...config.columns];
    await env.DB.prepare(`INSERT INTO ${config.table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`)
      .bind(p.id, p.student_id, ...values(kind, p)).run();
    return json({ id: p.id }, 201);
  }
  if (action === "update") {
    if (!p.id) return json({ error: "invalid_input" }, 400);
    const assignments = config.columns.map((column) => `${column} = ?`).join(", ");
    const result = await env.DB.prepare(`UPDATE ${config.table} SET ${assignments}, updated_at = datetime('now')
      WHERE id = ? AND student_id = ?`).bind(...values(kind, p), p.id, p.student_id).run();
    return result.meta.changes ? json({ id: p.id }) : json({ error: "not_found" }, 404);
  }
  return null;
}
