import { input, json } from "./http.js";
import { markOverdue } from "./overdue.js";
import { abandonLearningAttempt } from './learning.js';

const dateOnly = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const hasOffset = (value) => typeof value === "string" && /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) && Number.isFinite(Date.parse(value));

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

async function studentForList(env, studentId, actorId) {
  return env.DB.prepare(`SELECT s.id, s.timezone FROM students s WHERE s.id = ? AND s.archived_at IS NULL AND
    (s.user_id = ? OR EXISTS (SELECT 1 FROM parent_student_links l JOIN parents p ON p.id = l.parent_id
    WHERE l.student_id = s.id AND p.user_id = ?))`).bind(studentId, actorId, actorId).first();
}

async function taskRows(env, studentId, fromDate, toDate) {
  const result = await env.DB.prepare(`SELECT t.id, sp.id AS plan_id, t.title, t.task_type, t.status,
    t.scheduled_start, t.scheduled_end, t.estimated_minutes, t.actual_minutes, t.priority,
    t.subject_id, sub.name AS subject_name, t.curriculum_topic_id, ct.title AS topic_title,
    ct.learning_objective, t.reason_code, t.method, t.description, t.ai_reason, t.ai_status, t.completed_at,
    t.learning_unit_id, t.learning_unit_version_id, t.completion_policy, v.status AS content_status,
    lu.title AS learning_unit_title,
    (SELECT a.id FROM learning_attempts a WHERE a.task_id=t.id ORDER BY a.attempt_number DESC LIMIT 1) AS attempt_id,
    (SELECT a.state FROM learning_attempts a WHERE a.task_id=t.id ORDER BY a.attempt_number DESC LIMIT 1) AS attempt_state,
    (SELECT a.score FROM learning_attempts a WHERE a.task_id=t.id ORDER BY a.attempt_number DESC LIMIT 1) AS assessment_score,
    (SELECT a.mastery_status FROM learning_attempts a WHERE a.task_id=t.id ORDER BY a.attempt_number DESC LIMIT 1) AS mastery_status,
    (SELECT h.difficulty_rating FROM task_histories h WHERE h.task_id = t.id AND h.status = 'completed' LIMIT 1) AS difficulty_rating,
    (SELECT h.confidence_rating FROM task_histories h WHERE h.task_id = t.id AND h.status = 'completed' LIMIT 1) AS confidence_rating,
    (SELECT h.feedback_note FROM task_histories h WHERE h.task_id = t.id AND h.status = 'completed' LIMIT 1) AS feedback_note,
    (SELECT tp.next_review_at FROM student_topic_progress tp WHERE tp.student_id = sp.student_id
      AND tp.topic_id = t.curriculum_topic_id) AS next_review_at
    FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id
    LEFT JOIN subjects sub ON sub.id = t.subject_id
    LEFT JOIN curriculum_topics ct ON ct.id = t.curriculum_topic_id
    LEFT JOIN learning_units lu ON lu.id=t.learning_unit_id
    LEFT JOIN learning_unit_versions v ON v.id=t.learning_unit_version_id
    WHERE sp.student_id = ? AND (sp.status IN ('active', 'completed') OR (sp.status = 'archived' AND t.status = 'completed'))
      AND substr(t.scheduled_start, 1, 10) >= ? AND substr(t.scheduled_start, 1, 10) <= ?
    ORDER BY julianday(t.scheduled_start), t.id`).bind(studentId, fromDate, toDate).all();
  return result.results;
}

async function listTasks(request, env, path) {
  const p = await input(request);
  if (!p?.student_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
  const student = await studentForList(env, p.student_id, p.actor_id);
  if (!student) return json({ error: "not_found" }, 404);
  await markOverdue(env, student.id);
  let fromDate = p.from_date;
  let toDate = p.to_date;
  if (path === "/internal/tasks/today") fromDate = toDate = localDate(new Date(), student.timezone);
  if (!dateOnly(fromDate) || !dateOnly(toDate) || fromDate > toDate) return json({ error: "invalid_input" }, 400);
  return json({ tasks: await taskRows(env, p.student_id, fromDate, toDate) });
}

async function readProgress(request, env, path) {
  const p = await input(request);
  if (!p?.student_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
  const student = await studentForList(env, p.student_id, p.actor_id);
  if (!student) return json({ error: "not_found" }, 404);
  const today = localDate(new Date(), student.timezone);
  if (path === "/internal/progress/topics") {
    const topics = await env.DB.prepare(`SELECT ct.id AS topic_id, sub.id AS subject_id,
      sub.name AS subject_name, ct.title, ct.learning_objective, ct.order_index,
      tp.mastery,tp.algorithm_version,COALESCE(tp.mastery_status,'legacy_self_report') AS mastery_status,COALESCE(tp.evidence_count,0) AS evidence_count,
      COALESCE(tp.sessions_count, 0) AS sessions_count, tp.last_studied_at,
      tp.next_review_at, CASE WHEN tp.next_review_at IS NOT NULL AND tp.next_review_at <= ? THEN 1 ELSE 0 END AS review_due
      FROM student_subjects ss JOIN subjects sub ON sub.id = ss.subject_id
      JOIN curriculum_topics ct ON ct.subject_id = sub.id AND ct.grade = sub.grade AND ct.review_status = 'verified'
      LEFT JOIN student_topic_progress tp ON tp.student_id = ss.student_id AND tp.topic_id = ct.id
      WHERE ss.student_id = ? AND (ct.curriculum_variant_id IS NULL OR ct.curriculum_variant_id = ss.curriculum_variant_id)
      ORDER BY sub.name, ct.order_index, ct.id`).bind(today, p.student_id).all();
    return json({ topics: topics.results });
  }
  const subjects = await env.DB.prepare(`SELECT sub.id AS subject_id, sub.name AS subject_name,
    COUNT(ct.id) AS total_topics, COUNT(tp.topic_id) AS studied_topics, AVG(tp.mastery) AS average_mastery,
    COALESCE(SUM(CASE WHEN tp.next_review_at IS NOT NULL AND tp.next_review_at <= ? THEN 1 ELSE 0 END), 0) AS review_due_topics
    FROM student_subjects ss JOIN subjects sub ON sub.id = ss.subject_id
    LEFT JOIN curriculum_topics ct ON ct.subject_id = sub.id AND ct.grade = sub.grade AND ct.review_status = 'verified'
      AND (ct.curriculum_variant_id IS NULL OR ct.curriculum_variant_id = ss.curriculum_variant_id)
    LEFT JOIN student_topic_progress tp ON tp.student_id = ss.student_id AND tp.topic_id = ct.id
    WHERE ss.student_id = ? GROUP BY sub.id, sub.name ORDER BY sub.name, sub.id`).bind(today, p.student_id).all();
  return json({ subjects: subjects.results });
}

async function mutateTask(request, env, path) {
  const p = await input(request);
  const action = path.split("/").at(-1);
  if (!p?.task_id || !p?.actor_id || !p?.event_id || !/^[0-9a-f-]{36}$/i.test(p.event_id)) return json({ error: "invalid_input" }, 400);
  const eventAt = action === "complete" ? p.completed_at : p.event_at;
  if (!hasOffset(eventAt)) return json({ error: "invalid_input" }, 400);
  if (action === "complete" && (!Number.isInteger(p.actual_minutes) || p.actual_minutes < 0 || p.actual_minutes > 600 ||
      !Number.isInteger(p.difficulty_rating) || p.difficulty_rating < 1 || p.difficulty_rating > 5 ||
      !Number.isInteger(p.confidence_rating) || p.confidence_rating < 1 || p.confidence_rating > 5)) return json({ error: "invalid_input" }, 400);
  if (action === "skip" && p.feedback_note != null && (typeof p.feedback_note !== "string" || p.feedback_note.length > 1000)) return json({ error: "invalid_input" }, 400);

  const owner = await env.DB.prepare(`SELECT s.id, s.timezone, t.status, t.curriculum_topic_id,t.completion_policy
    FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id JOIN students s ON s.id = sp.student_id
    WHERE t.id = ? AND sp.status = 'active' AND s.user_id = ? AND s.archived_at IS NULL`).bind(p.task_id, p.actor_id).first();
  if (!owner) return json({ error: "not_found" }, 404);
  if (action === "complete" && owner.completion_policy !== "legacy_self_report") {
    return json({ error: "session_evidence_required" }, 409);
  }
  await markOverdue(env, owner.id);
  const eventStatus = action === "start" ? "in_progress" : action === "skip" ? "skipped" : "completed";
  const prior = await env.DB.prepare(`SELECT h.task_id, h.status FROM task_histories h
    WHERE h.idempotency_key = ?`).bind(p.event_id).first();
  if (prior) return prior.task_id === p.task_id && prior.status === eventStatus
    ? json({ task_id: prior.task_id, status: prior.status, idempotent: true })
    : json({ error: "event_id_conflict" }, 409);
  if (action === 'skip' && owner.completion_policy !== 'legacy_self_report') {
    const active=await env.DB.prepare("SELECT id,state FROM learning_attempts WHERE task_id=? AND state IN ('in_progress','submitted')").bind(p.task_id).first();
    if(active){
      if(active.state==='submitted')return json({error:'attempt_state_conflict'},409);
      const response=await abandonLearningAttempt(env,{actor_id:p.actor_id,attempt_id:active.id,event_id:p.event_id,feedback_note:p.feedback_note??null});
      if(response.status!==200)return response;
      const abandoned=await response.json();const task=await env.DB.prepare('SELECT status FROM study_tasks WHERE id=?').bind(p.task_id).first();
      return json({task_id:p.task_id,status:task.status,idempotent:abandoned.idempotent});
    }
  }

  const updateSql = action === "start"
    ? `UPDATE study_tasks SET status = 'in_progress', started_at = ?, updated_at = datetime('now')
       WHERE id = ? AND status IN ('pending', 'missed') AND study_plan_id IN
       (SELECT sp.id FROM study_plans sp JOIN students s ON s.id = sp.student_id WHERE sp.status = 'active' AND s.user_id = ? AND s.archived_at IS NULL)`
    : action === "skip"
      ? `UPDATE study_tasks SET status = 'skipped', skipped_at = ?, updated_at = datetime('now')
         WHERE id = ? AND status IN ('pending', 'in_progress', 'missed') AND study_plan_id IN
         (SELECT sp.id FROM study_plans sp JOIN students s ON s.id = sp.student_id WHERE sp.status = 'active' AND s.user_id = ? AND s.archived_at IS NULL)
         AND NOT EXISTS(SELECT 1 FROM learning_attempts a WHERE a.task_id=study_tasks.id AND a.state IN ('in_progress','submitted'))`
      : `UPDATE study_tasks SET status = 'completed', actual_minutes = ?, completed_at = ?, updated_at = datetime('now')
         WHERE id = ? AND status IN ('pending', 'in_progress', 'missed') AND study_plan_id IN
         (SELECT sp.id FROM study_plans sp JOIN students s ON s.id = sp.student_id WHERE sp.status = 'active' AND s.user_id = ? AND s.archived_at IS NULL)`;
  const update = action === "complete"
    ? env.DB.prepare(updateSql).bind(p.actual_minutes, p.completed_at, p.task_id, p.actor_id)
    : env.DB.prepare(updateSql).bind(eventAt, p.task_id, p.actor_id);

  const commandToken = crypto.randomUUID();
  const marker = action === "start" ? "started_at" : action === "skip" ? "skipped_at" : "completed_at";
  const historyGuard = action === "start"
    ? "AND NOT EXISTS (SELECT 1 FROM task_histories existing WHERE existing.task_id = t.id AND existing.status = 'in_progress')"
    : action === "skip"
      ? "AND NOT EXISTS (SELECT 1 FROM task_histories existing WHERE existing.task_id = t.id AND existing.status = 'skipped')"
      : "AND NOT EXISTS (SELECT 1 FROM task_histories existing WHERE existing.task_id = t.id AND existing.status = 'completed')";
  const history = env.DB.prepare(`INSERT INTO task_histories
    (id, task_id, student_id, status, actual_minutes, difficulty_rating, confidence_rating,
     feedback_note, completed_at, idempotency_key, command_token)
    SELECT ?, t.id, sp.student_id, ?, ?, ?, ?, ?, ?, ?, ?
    FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id JOIN students s ON s.id = sp.student_id
    WHERE t.id = ? AND sp.status = 'active' AND s.user_id = ? AND t.status = ? AND t.${marker} = ?
      ${historyGuard}
      AND NOT EXISTS (SELECT 1 FROM task_histories existing WHERE existing.idempotency_key = ?)`)
    .bind(p.event_id, eventStatus, action === "complete" ? p.actual_minutes : null,
      action === "complete" ? p.difficulty_rating : null,
      action === "complete" ? p.confidence_rating : null,
      action === "skip" ? p.feedback_note ?? null : action === "complete" ? p.feedback_note ?? null : null,
      action === "complete" ? p.completed_at : null, p.event_id, commandToken, p.task_id, p.actor_id,
      eventStatus, eventAt, p.event_id);

  const statements = [update, history];
  const reviewDays = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 };
  if (action === "complete" && owner.curriculum_topic_id) {
    let studyDate;
    try { studyDate = localDate(p.completed_at, owner.timezone); }
    catch { return json({ error: "invalid_timezone" }, 503); }
    const nextReview = addDays(studyDate, reviewDays[p.confidence_rating]);
    const signal = Math.max(0, Math.min(100, p.confidence_rating * 20 - (p.difficulty_rating - 3) * 5));
    statements.push(env.DB.prepare(`INSERT INTO student_topic_progress
      (student_id, topic_id, mastery, sessions_count, last_studied_at, next_review_at,
       last_confidence, last_difficulty, algorithm_version, updated_at)
      SELECT h.student_id, t.curriculum_topic_id, ?, 1, h.completed_at, ?,
        h.confidence_rating, h.difficulty_rating, 'confidence-v1', datetime('now')
      FROM task_histories h JOIN study_tasks t ON t.id = h.task_id
      WHERE h.id = ? AND h.command_token = ? AND h.status = 'completed' AND t.curriculum_topic_id IS NOT NULL
      ON CONFLICT(student_id, topic_id) DO UPDATE SET
        mastery = MIN(100, MAX(0, student_topic_progress.mastery * 0.7 + excluded.mastery * 0.3)),
        sessions_count = student_topic_progress.sessions_count + 1,
        last_studied_at = excluded.last_studied_at, next_review_at = excluded.next_review_at,
        last_confidence = excluded.last_confidence, last_difficulty = excluded.last_difficulty,
        algorithm_version = excluded.algorithm_version, updated_at = datetime('now')
        WHERE student_topic_progress.algorithm_version != 'evidence-v2'`)
      .bind(signal, nextReview, p.event_id, commandToken));
  }
  const results = await env.DB.batch(statements);
  if (results[0].meta.changes < 1 || results[1].meta.changes < 1) {
    const recorded = await env.DB.prepare(`SELECT task_id, status FROM task_histories WHERE idempotency_key = ?`)
      .bind(p.event_id).first();
    if (recorded?.task_id === p.task_id && recorded.status === eventStatus) {
      return json({ task_id: p.task_id, status: recorded.status, idempotent: true });
    }
    return json({ error: "task_state_conflict" }, 409);
  }
  let progress = null;
  if (action === "complete" && owner.curriculum_topic_id) {
    progress = await env.DB.prepare(`SELECT mastery, next_review_at FROM student_topic_progress
      WHERE student_id = ? AND topic_id = ?`).bind(owner.id, owner.curriculum_topic_id).first();
  }
  return json({ task_id: p.task_id, status: eventStatus, idempotent: false,
    mastery: progress?.mastery ?? null, next_review_at: progress?.next_review_at ?? null });
}

export async function handleTaskCommand(request, env, path) {
  if (request.method !== "POST") return null;
  if (path === "/internal/tasks/list" || path === "/internal/tasks/today") return listTasks(request, env, path);
  if (path === "/internal/progress/topics" || path === "/internal/progress/subjects") return readProgress(request, env, path);
  if (["/internal/tasks/start", "/internal/tasks/complete", "/internal/tasks/skip"].includes(path)) {
    return mutateTask(request, env, path);
  }
  return null;
}
