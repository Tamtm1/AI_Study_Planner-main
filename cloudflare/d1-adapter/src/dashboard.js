import { input, json } from "./http.js";
import { markOverdue } from "./overdue.js";

function localDate(instant, timezone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date(instant));
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function addDays(value, days) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function monday(value) {
  const [year, month, day] = value.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return addDays(value, -((weekday + 6) % 7));
}

function validWeek(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value &&
    date.getUTCDay() === 1 && date.getUTCFullYear() >= 2000 && date.getUTCFullYear() <= 2100;
}

function dashboardQueries(env, student, today, weekStart, weekEnd) {
  const tasks = env.DB.prepare(`SELECT t.id, sp.id AS plan_id, t.title, t.task_type, t.status,
    t.scheduled_start, t.scheduled_end, t.estimated_minutes, t.actual_minutes, t.priority,
    t.subject_id, sub.name AS subject_name, t.curriculum_topic_id, ct.title AS topic_title,
    lu.title AS learning_unit_title,
    ct.learning_objective, t.reason_code, t.method, t.description, t.ai_reason, t.ai_status,
    t.completed_at FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id
    LEFT JOIN subjects sub ON sub.id = t.subject_id
    LEFT JOIN curriculum_topics ct ON ct.id = t.curriculum_topic_id
    LEFT JOIN learning_units lu ON lu.id = t.learning_unit_id
    WHERE sp.student_id = ? AND (sp.status IN ('active', 'completed') OR (sp.status = 'archived' AND t.status = 'completed'))
      AND substr(t.scheduled_start, 1, 10) = ? ORDER BY julianday(t.scheduled_start), t.id`)
    .bind(student.id, today);
  const metrics = `COUNT(CASE WHEN t.status IN ('pending', 'in_progress', 'completed', 'skipped', 'missed') THEN 1 END) AS total_tasks,
    COUNT(CASE WHEN t.status = 'completed' THEN 1 END) AS completed_tasks,
    COUNT(CASE WHEN t.status = 'in_progress' THEN 1 END) AS in_progress_tasks,
    COUNT(CASE WHEN t.status = 'pending' THEN 1 END) AS pending_tasks,
    COUNT(CASE WHEN t.status = 'missed' THEN 1 END) AS missed_tasks,
    COUNT(CASE WHEN t.status = 'skipped' THEN 1 END) AS skipped_tasks,
    COALESCE(SUM(CASE WHEN t.status IN ('pending', 'in_progress', 'completed', 'skipped', 'missed') THEN t.estimated_minutes ELSE 0 END), 0) AS planned_minutes,
    COALESCE(SUM(CASE WHEN t.status = 'completed' THEN t.actual_minutes ELSE 0 END), 0) AS actual_minutes
  `;
  // Retain recorded outcomes after archive; cancelled pending sessions are rescheduled.
  const reportSource = `
    FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id
    WHERE sp.student_id = ? AND (sp.status IN ('active', 'completed') OR
      (sp.status = 'archived' AND t.status IN ('completed', 'skipped', 'missed')))
      AND substr(t.scheduled_start, 1, 10) >= ? AND substr(t.scheduled_start, 1, 10) <= ?`;
  const summary = env.DB.prepare(`SELECT ${metrics} ${reportSource}`)
    .bind(student.id, weekStart, weekEnd);
  const daily = env.DB.prepare(`SELECT substr(t.scheduled_start, 1, 10) AS date, ${metrics}
    ${reportSource} GROUP BY substr(t.scheduled_start, 1, 10) ORDER BY date`)
    .bind(student.id, weekStart, weekEnd);
  const subjects = env.DB.prepare(`SELECT sub.id AS subject_id, sub.name AS subject_name,
    COUNT(ct.id) AS total_topics, COUNT(tp.topic_id) AS studied_topics, AVG(tp.mastery) AS average_mastery,
    COALESCE(SUM(CASE WHEN tp.next_review_at IS NOT NULL AND tp.next_review_at <= ? THEN 1 ELSE 0 END), 0) AS review_due_topics
    FROM student_subjects ss JOIN subjects sub ON sub.id = ss.subject_id
    LEFT JOIN curriculum_topics ct ON ct.subject_id = sub.id AND ct.grade = sub.grade AND ct.review_status = 'verified'
      AND (ct.curriculum_variant_id IS NULL OR ct.curriculum_variant_id = ss.curriculum_variant_id)
    LEFT JOIN student_topic_progress tp ON tp.student_id = ss.student_id AND tp.topic_id = ct.id
    WHERE ss.student_id = ? GROUP BY sub.id, sub.name ORDER BY sub.name, sub.id`)
    .bind(today, student.id);
  const reviews = env.DB.prepare(`SELECT ct.id AS topic_id, sub.id AS subject_id,
    sub.name AS subject_name, ct.title, ct.learning_objective, ct.order_index, tp.mastery,
    tp.sessions_count, tp.last_studied_at, tp.next_review_at, 1 AS review_due
    FROM student_topic_progress tp JOIN curriculum_topics ct ON ct.id = tp.topic_id
    JOIN subjects sub ON sub.id = ct.subject_id
    JOIN student_subjects ss ON ss.student_id = tp.student_id AND ss.subject_id = ct.subject_id
    WHERE tp.student_id = ? AND ct.review_status = 'verified'
      AND (ct.curriculum_variant_id IS NULL OR ct.curriculum_variant_id = ss.curriculum_variant_id)
      AND tp.next_review_at IS NOT NULL AND tp.next_review_at <= ?
    ORDER BY tp.next_review_at, sub.name, ct.order_index LIMIT 10`).bind(student.id, today);
  const recent = env.DB.prepare(`SELECT t.id, t.title, sub.name AS subject_name, t.actual_minutes,
    t.estimated_minutes, t.completed_at,
    (SELECT h.difficulty_rating FROM task_histories h WHERE h.task_id = t.id AND h.status = 'completed' LIMIT 1) AS difficulty_rating,
    (SELECT h.confidence_rating FROM task_histories h WHERE h.task_id = t.id AND h.status = 'completed' LIMIT 1) AS confidence_rating,
    (SELECT h.feedback_note FROM task_histories h WHERE h.task_id = t.id AND h.status = 'completed' LIMIT 1) AS feedback_note
    FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id
    LEFT JOIN subjects sub ON sub.id = t.subject_id
    WHERE sp.student_id = ? AND sp.status IN ('active', 'completed', 'archived') AND t.status = 'completed'
      AND substr(t.scheduled_start, 1, 10) >= ? AND substr(t.scheduled_start, 1, 10) <= ?
    ORDER BY t.completed_at DESC, t.id LIMIT 5`).bind(student.id, weekStart, weekEnd);
  const upcoming = env.DB.prepare(`SELECT t.id, sp.id AS plan_id, t.title, t.task_type, t.status,
    t.scheduled_start, t.scheduled_end, t.estimated_minutes, t.actual_minutes, t.priority,
    t.subject_id, sub.name AS subject_name, t.curriculum_topic_id, ct.title AS topic_title,
    lu.title AS learning_unit_title,
    ct.learning_objective, t.reason_code, t.method, t.description, t.ai_reason, t.ai_status,
    t.completed_at FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id
    LEFT JOIN subjects sub ON sub.id = t.subject_id
    LEFT JOIN curriculum_topics ct ON ct.id = t.curriculum_topic_id
    LEFT JOIN learning_units lu ON lu.id = t.learning_unit_id
    WHERE sp.student_id = ? AND sp.status = 'active'
      AND t.status IN ('pending', 'in_progress')
      AND substr(t.scheduled_start, 1, 10) >= ? AND substr(t.scheduled_start, 1, 10) <= ?
    ORDER BY julianday(t.scheduled_start), t.id LIMIT 5`)
    .bind(student.id, today, addDays(today, 14));
  return [summary, tasks, subjects, reviews, recent, upcoming, daily];
}

function serializeDashboard(student, today, weekStart, weekEnd, results) {
  const summary = results[0].results[0] ?? {};
  const totalTasks = summary.total_tasks ?? 0;
  const completedTasks = summary.completed_tasks ?? 0;
  return {
    student,
    timezone: student.timezone,
    today,
    week_start: weekStart,
    week_end: weekEnd,
    week: {
      total_tasks: totalTasks,
      completed_tasks: completedTasks,
      in_progress_tasks: summary.in_progress_tasks ?? 0,
      pending_tasks: summary.pending_tasks ?? 0,
      missed_tasks: summary.missed_tasks ?? 0,
      skipped_tasks: summary.skipped_tasks ?? 0,
      planned_minutes: summary.planned_minutes ?? 0,
      actual_minutes: summary.actual_minutes ?? 0,
      completion_rate: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
    },
    daily: Array.from({ length: 7 }, (_, index) => {
      const date = addDays(weekStart, index);
      const row = results[6].results.find(item => item.date === date);
      return { date, total_tasks: row?.total_tasks ?? 0, completed_tasks: row?.completed_tasks ?? 0,
        skipped_tasks: row?.skipped_tasks ?? 0, planned_minutes: row?.planned_minutes ?? 0,
        actual_minutes: row?.actual_minutes ?? 0 };
    }),
    today_tasks: results[1].results,
    subjects: results[2].results,
    review_due_topics: results[3].results,
    recent_activity: results[4].results,
    upcoming_tasks: results[5].results,
  };
}

export async function handleDashboardCommand(request, env, path) {
  if (request.method !== "POST") return null;
  if (path === "/internal/dashboard/student") {
    const p = await input(request);
    if (!p?.student_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
    if (p.week_start != null && !validWeek(p.week_start)) return json({ error: "invalid_input" }, 400);
    const student = await env.DB.prepare(`SELECT s.id, s.display_name AS full_name, s.grade, s.timezone,
      s.school_name, s.account_provisioned AS has_login, s.created_at
      FROM students s WHERE s.id = ? AND s.archived_at IS NULL AND (s.user_id = ? OR EXISTS
      (SELECT 1 FROM parent_student_links l JOIN parents parent ON parent.id = l.parent_id
      WHERE l.student_id = s.id AND parent.user_id = ?))`)
      .bind(p.student_id, p.actor_id, p.actor_id).first();
    if (!student) return json({ error: "not_found" }, 404);
    await markOverdue(env, student.id);
    const today = localDate(new Date(), student.timezone);
    const weekStart = p.week_start ?? monday(today);
    const weekEnd = addDays(weekStart, 6);
    const results = await env.DB.batch(dashboardQueries(env, student, today, weekStart, weekEnd));
    return json(serializeDashboard(student, today, weekStart, weekEnd, results));
  }
  if (path === "/internal/dashboard/parent") {
    const p = await input(request);
    if (!p?.actor_id) return json({ error: "invalid_input" }, 400);
    const studentsResult = await env.DB.prepare(`SELECT s.id, s.display_name AS full_name, s.grade,
      s.timezone, s.school_name, s.account_provisioned AS has_login, s.created_at
      FROM students s JOIN parent_student_links l ON l.student_id = s.id
      JOIN parents parent ON parent.id = l.parent_id
      WHERE parent.user_id = ? AND s.archived_at IS NULL ORDER BY s.display_name, s.id`)
      .bind(p.actor_id).all();
    const students = studentsResult.results;
    if (!students.length) return json({ students: [] });
    for (const student of students) await markOverdue(env, student.id);
    const groups = students.map((student) => {
      const today = localDate(new Date(), student.timezone);
      const weekStart = monday(today);
      const weekEnd = addDays(weekStart, 6);
      return { today, weekStart, weekEnd };
    });
    const statements = students.flatMap((student, index) => dashboardQueries(
      env, student, groups[index].today, groups[index].weekStart, groups[index].weekEnd,
    ));
    const results = await env.DB.batch(statements);
    const dashboards = students.map((student, index) => {
      const offset = index * 7;
      return serializeDashboard(student, groups[index].today, groups[index].weekStart,
        groups[index].weekEnd, results.slice(offset, offset + 7));
    });
    return json({ students: dashboards });
  }
  return null;
}
