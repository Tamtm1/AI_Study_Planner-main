import { input, json } from "./http.js";
import { markOverdue } from "./overdue.js";

const hasOffset = (value) => typeof value === "string" && /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) && Number.isFinite(Date.parse(value));
const validGoalSummary = (summary) => summary && typeof summary === "object" &&
  ["default", "goal", "subject_goals"].includes(summary.source) &&
  [summary.target_minutes, summary.scheduled_minutes, summary.shortfall_minutes]
    .every((value) => Number.isInteger(value) && value >= 0) &&
  summary.shortfall_minutes === Math.max(0, summary.target_minutes - summary.scheduled_minutes) &&
  (summary.shortfall_minutes === 0 ? summary.shortfall_reason === null :
    ["INSUFFICIENT_TIME", "NO_ELIGIBLE_TOPICS", "MINIMUM_SESSION", "INSUFFICIENT_STUDY_CAPACITY", "LEARNING_CONTENT_UNAVAILABLE"].includes(summary.shortfall_reason)) &&
  Array.isArray(summary.subjects) && summary.subjects.length <= 20 &&
  summary.subjects.every((item) => typeof item.subject_id === "string" &&
    typeof item.subject_name === "string" && item.subject_name.length <= 255 &&
    [item.target_minutes, item.scheduled_minutes, item.shortfall_minutes]
      .every((value) => Number.isInteger(value) && value >= 0) &&
    item.shortfall_minutes === Math.max(0, item.target_minutes - item.scheduled_minutes));

async function readPlan(db, plan) {
  await markOverdue({ DB: db }, plan.student_id);
  const tasks = await db.prepare(`SELECT t.id, t.subject_id, s.name AS subject_name,
    t.curriculum_topic_id AS topic_id, ct.title AS topic_title, ct.learning_objective,
    t.scheduled_start AS start, t.scheduled_end AS end, t.estimated_minutes AS planned_minutes,
    t.priority, t.reason_code, t.method, t.description, t.ai_reason, t.ai_status, t.status,
    t.learning_unit_id,t.learning_unit_version_id,t.completion_policy,lu.title AS learning_unit_title
    FROM study_tasks t
    JOIN subjects s ON s.id = t.subject_id
    JOIN curriculum_topics ct ON ct.id = t.curriculum_topic_id
    LEFT JOIN learning_units lu ON lu.id=t.learning_unit_id
    WHERE t.study_plan_id = ? ORDER BY t.scheduled_start, t.id`).bind(plan.id).all();
  return {
    id: plan.id, student_id: plan.student_id, week_start: plan.start_date,
    week_end: plan.end_date, planner_version: plan.generation_notes.split(";")[0],
    tasks: tasks.results, generation_key: plan.last_generation_key,
    total_minutes: tasks.results.reduce((total, task) => total +
      (["pending", "in_progress", "completed"].includes(task.status) ? task.planned_minutes : 0), 0),
    goal_summary: plan.goal_summary_json ? JSON.parse(plan.goal_summary_json) : null,
  };
}

export async function handlePlanCommand(request, env, path) {
  if (request.method !== "POST") return null;
  if (path === "/internal/plans/archive") {
    const p = await input(request);
    if (!p?.plan_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
    const plan = await env.DB.prepare(`SELECT sp.id, sp.student_id, sp.status FROM study_plans sp JOIN students s ON s.id = sp.student_id
      WHERE sp.id = ? AND s.archived_at IS NULL AND EXISTS (SELECT 1 FROM parent_student_links l
        JOIN parents parent ON parent.id = l.parent_id WHERE l.student_id = s.id AND parent.user_id = ?)`)
      .bind(p.plan_id, p.actor_id).first();
    if (!plan) return json({ error: "not_found" }, 404);
    await markOverdue(env, plan.student_id);
    if (plan.status === "archived") return json({ id: plan.id, status: "archived", idempotent: true });
    const results = await env.DB.batch([
      env.DB.prepare(`UPDATE study_plans SET status = 'archived', updated_at = datetime('now')
        WHERE id = ? AND status = 'active' AND NOT EXISTS
          (SELECT 1 FROM study_tasks t WHERE t.study_plan_id = study_plans.id AND t.status = 'in_progress')`)
        .bind(plan.id),
      env.DB.prepare(`UPDATE study_tasks SET status = 'rescheduled', updated_at = datetime('now')
        WHERE study_plan_id = ? AND status = 'pending' AND EXISTS
          (SELECT 1 FROM study_plans sp WHERE sp.id = study_tasks.study_plan_id AND sp.status = 'archived')`)
        .bind(plan.id),
    ]);
    return results[0].meta.changes >= 1 ? json({ id: plan.id, status: "archived" }) : json({ error: "plan_has_in_progress_tasks" }, 409);
  }
  if (path === "/internal/plans/list") {
    const p = await input(request);
    if (!p?.student_id || !p?.actor_id || !Number.isInteger(p.limit) || p.limit < 1 || p.limit > 100 ||
        !Number.isInteger(p.offset) || p.offset < 0 || p.offset > 10000) return json({ error: "invalid_input" }, 400);
    const allowed = await env.DB.prepare(`SELECT 1 FROM students s WHERE s.id = ? AND s.archived_at IS NULL AND
      (s.user_id = ? OR EXISTS (SELECT 1 FROM parent_student_links l JOIN parents parent ON parent.id = l.parent_id
      WHERE l.student_id = s.id AND parent.user_id = ?))`).bind(p.student_id, p.actor_id, p.actor_id).first();
    if (!allowed) return json({ error: "forbidden" }, 403);
    await markOverdue(env, p.student_id);
    const rows = await env.DB.prepare(`SELECT sp.id, sp.student_id, sp.start_date AS week_start,
      sp.end_date AS week_end, sp.status, sp.created_at,
      substr(sp.generation_notes, 1, instr(sp.generation_notes, ';') - 1) AS planner_version,
      COUNT(CASE WHEN t.status IN ('pending', 'in_progress', 'completed') THEN t.id END) AS task_count,
      COALESCE(SUM(CASE WHEN t.status IN ('pending', 'in_progress', 'completed')
        THEN t.estimated_minutes ELSE 0 END), 0) AS total_minutes
      FROM study_plans sp LEFT JOIN study_tasks t ON t.study_plan_id = sp.id
      WHERE sp.student_id = ? AND sp.generation_notes LIKE 'greedy-topics-v%;%'
      GROUP BY sp.id ORDER BY sp.start_date DESC, sp.id DESC LIMIT ? OFFSET ?`)
      .bind(p.student_id, p.limit, p.offset).all();
    return json({ plans: rows.results });
  }
  if (path === "/internal/plans/get") {
    const p = await input(request);
    if (!p?.plan_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
    const plan = await env.DB.prepare(`SELECT sp.id, sp.student_id, sp.start_date, sp.end_date,
      sp.generation_notes, sp.last_generation_key, sp.goal_summary_json FROM study_plans sp
      JOIN students s ON s.id = sp.student_id WHERE sp.id = ? AND s.archived_at IS NULL
      AND sp.generation_notes LIKE 'greedy-topics-v%;%'
      AND (s.user_id = ? OR EXISTS (SELECT 1 FROM parent_student_links l JOIN parents parent ON parent.id = l.parent_id
      WHERE l.student_id = s.id AND parent.user_id = ?))`)
      .bind(p.plan_id, p.actor_id, p.actor_id).first();
    return plan ? json({ plan: await readPlan(env.DB, plan) }) : json({ error: "not_found" }, 404);
  }
  if (path === "/internal/plans/current") {
    const p = await input(request);
    if (!p?.student_id || !p?.actor_id || !/^\d{4}-\d{2}-\d{2}$/.test(p.week_start ?? "")) return json({ error: "invalid_input" }, 400);
    const allowed = await env.DB.prepare(`SELECT 1 FROM students s WHERE s.id = ? AND s.archived_at IS NULL AND
      (s.user_id = ? OR EXISTS (SELECT 1 FROM parent_student_links l JOIN parents parent ON parent.id = l.parent_id
      WHERE l.student_id = s.id AND parent.user_id = ?))`).bind(p.student_id, p.actor_id, p.actor_id).first();
    if (!allowed) return json({ error: "forbidden" }, 403);
    await markOverdue(env, p.student_id);
    const plan = await env.DB.prepare(`SELECT id, student_id, start_date, end_date, generation_notes,
      last_generation_key, goal_summary_json
      FROM study_plans WHERE student_id = ? AND start_date = ? AND status = 'active'
      AND generation_notes LIKE 'greedy-topics-v%;%' LIMIT 1`).bind(p.student_id, p.week_start).first();
    if (!plan) return json({ plan: null });
    return json({ plan: await readPlan(env.DB, plan) });
  }
  if (path !== "/internal/plans/create" && path !== "/internal/plans/regenerate") return null;
  const p = await input(request);
  const plan = p?.plan;
  const tasks = p?.tasks;
  if (!plan?.id || !plan?.student_id || !plan?.actor_id || typeof plan.title !== "string" ||
      !plan.title.trim() || plan.title.length > 255 ||
      !Number.isSafeInteger(plan.input_revision) || plan.input_revision < 0 ||
      typeof plan.generation_notes !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(plan.week_start ?? "") ||
      !/^\d{4}-\d{2}-\d{2}$/.test(plan.week_end ?? "") || plan.week_start > plan.week_end ||
      !validGoalSummary(plan.goal_summary) ||
      !Array.isArray(tasks) || (tasks.length === 0 && path !== "/internal/plans/regenerate") ||
      tasks.length > 100) return json({ error: "invalid_input" }, 400);
  if (!tasks.every((task) => task?.id && task?.subject_id && task?.topic_id &&
      typeof task.title === "string" && task.title.trim().length > 0 && task.title.length <= 255 &&
      ["active_recall", "worked_example", "practice_questions", "flashcards", "spaced_practice", "concept_map", "self_explanation"].includes(task.method) &&
      typeof task.description === "string" && task.description.trim().length > 0 && task.description.length <= 400 &&
      typeof task.ai_reason === "string" && task.ai_reason.trim().length >= 5 && task.ai_reason.length <= 180 &&
      ["generated", "fallback"].includes(task.ai_status) &&
      hasOffset(task.scheduled_start) && hasOffset(task.scheduled_end) &&
      task.scheduled_start.slice(0, 10) >= plan.week_start && task.scheduled_start.slice(0, 10) <= plan.week_end &&
      task.scheduled_end.slice(0, 10) >= plan.week_start && task.scheduled_end.slice(0, 10) <= plan.week_end &&
      Date.parse(task.scheduled_start) < Date.parse(task.scheduled_end) &&
      Number.isInteger(task.planned_minutes) && task.planned_minutes > 0 &&
      Date.parse(task.scheduled_end) - Date.parse(task.scheduled_start) === task.planned_minutes * 60_000 &&
      Number.isInteger(task.priority) && task.priority >= 1 && task.priority <= 5 &&
      ["WEAK_SUBJECT", "GOAL_SUBJECT", "LOW_STRENGTH", "LOW_MASTERY", "REVIEW_DUE", "CURRICULUM_ORDER"].includes(task.reason_code))) {
    return json({ error: "invalid_input" }, 400);
  }
  const times = tasks.map((task) => [Date.parse(task.scheduled_start), Date.parse(task.scheduled_end)]).sort((a, b) => a[0] - b[0]);
  if (times.some((row, index) => index > 0 && row[0] < times[index - 1][1])) return json({ error: "plan_conflict" }, 409);
  const authorized = await env.DB.prepare(`SELECT 1 FROM students s WHERE s.id = ? AND s.archived_at IS NULL
    AND EXISTS (SELECT 1 FROM parent_student_links l JOIN parents p ON p.id = l.parent_id
    WHERE l.student_id = s.id AND p.user_id = ?)`).bind(plan.student_id, plan.actor_id).first();
  if (!authorized) return json({ error: "forbidden" }, 403);

  const interactive = tasks.filter(task => ["assessment_required","activity_evidence"].includes(task.completion_policy));
  if (interactive.length) {
    if (interactive.length !== tasks.length) return json({error:"mixed_completion_policy"},422);
    const preview = p.content_preview === true && !["staging","production"].includes(env.ENVIRONMENT);
    for (const task of interactive) {
      if (!["study","review"].includes(task.task_type??"study")) return json({error:"invalid_input"},400);
      const content = await env.DB.prepare(`SELECT u.id,u.estimated_minutes,v.id AS version_id,v.content_hash,v.status,
        json_extract(v.content_json,'$.completion_policy') AS completion_policy
        FROM learning_units u JOIN learning_unit_versions v ON v.unit_id=u.id
        WHERE u.id=? AND u.topic_id=? AND v.id=? AND u.is_active=1`)
        .bind(task.learning_unit_id,task.topic_id,task.learning_unit_version_id).first();
      if (!content || content.content_hash !== task.content_snapshot_hash ||
          !(content.status === "published" || preview && content.status === "draft") ||
          task.completion_policy !== (content.completion_policy??"assessment_required") ||
          task.planned_minutes < content.estimated_minutes) return json({error:"learning_content_unavailable"},422);
      if (task.task_type === "review") {
        const progress = await env.DB.prepare(`SELECT next_review_at FROM student_unit_progress WHERE student_id=? AND unit_id=?`)
          .bind(plan.student_id,task.learning_unit_id).first();
        if (!progress?.next_review_at || progress.next_review_at > task.scheduled_start.slice(0,10))
          return json({error:"review_not_due"},422);
      }
    }
    const limits = await env.DB.prepare(`SELECT max_daily_sessions,max_new_units_per_subject_per_day,break_minutes
      FROM student_settings WHERE student_id=?`).bind(plan.student_id).first();
    const fixed = await env.DB.prepare(`SELECT t.id,t.subject_id,t.scheduled_start,t.scheduled_end,t.task_type
      FROM study_tasks t JOIN study_plans sp ON sp.id=t.study_plan_id WHERE sp.student_id=?
      AND sp.status IN ('active','completed') AND t.status IN ('pending','in_progress','completed')
      AND t.scheduled_start>=? AND t.scheduled_start<? AND NOT (sp.id=? AND t.status='pending')`)
      .bind(plan.student_id,plan.week_start,plan.week_end+"T23:59:59",plan.id).all();
    const all = [...fixed.results,...interactive].sort((a,b)=>Date.parse(a.scheduled_start)-Date.parse(b.scheduled_start));
    const counts = new Map(), newCounts = new Map(), addedIds = new Set(interactive.map(task=>task.id));
    for (const task of all) {
      const day = task.scheduled_start.slice(0,10), key=day+":"+task.subject_id;
      counts.set(day,(counts.get(day)||0)+1);
      if (task.task_type !== "review") newCounts.set(key,(newCounts.get(key)||0)+1);
    }
    for (const task of interactive) {
      const day = task.scheduled_start.slice(0,10), key=day+":"+task.subject_id;
      if (counts.get(day)>(limits?.max_daily_sessions??3) ||
          task.task_type !== "review" && newCounts.get(key)>(limits?.max_new_units_per_subject_per_day??1))
        return json({error:"INSUFFICIENT_STUDY_CAPACITY"},409);
    }
    for (let index=1; index<all.length; index++) {
      const prior=all[index-1],task=all[index];
      // Retained sessions remain readable; reject a new session that worsens either neighbor.
      if (!(addedIds.has(prior.id)||addedIds.has(task.id)) || prior.scheduled_start.slice(0,10)!==task.scheduled_start.slice(0,10)) continue;
      if (prior.subject_id===task.subject_id || Date.parse(task.scheduled_start)-Date.parse(prior.scheduled_end)<Math.max(10,limits?.break_minutes??10)*60000)
        return json({error:"INSUFFICIENT_STUDY_CAPACITY"},409);
    }
  }

  if (tasks.length) {
    const pairs = JSON.stringify(tasks.map((task) => [task.topic_id, task.subject_id]));
    const matches = await env.DB.prepare(`SELECT COUNT(*) AS count FROM json_each(?) submitted
      JOIN curriculum_topics ct ON ct.id = json_extract(submitted.value, '$[0]')
        AND ct.subject_id = json_extract(submitted.value, '$[1]')
        AND ct.grade = (SELECT grade FROM students WHERE id = ?) AND ct.review_status = 'verified'
      JOIN subjects sub ON sub.id = ct.subject_id AND sub.code NOT IN ('FOREIGN_LANGUAGE_2', 'ETHNIC_LANGUAGE')
      JOIN student_subjects ss ON ss.student_id = ? AND ss.subject_id = ct.subject_id
        AND (ct.curriculum_variant_id IS NULL OR ct.curriculum_variant_id = ss.curriculum_variant_id)`)
      .bind(pairs, plan.student_id, plan.student_id).first();
    if (matches.count !== tasks.length) return json({ error: "invalid_curriculum_assignment" }, 422);
  }

  if (path === "/internal/plans/regenerate") {
    if (typeof p.generation_key !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(p.generation_key) ||
        typeof p.command_token !== "string" || !/^[0-9a-f-]{36}$/i.test(p.command_token) ||
        !(p.expected_generation_key === null || typeof p.expected_generation_key === "string")) {
      return json({ error: "invalid_input" }, 400);
    }
    const current = await env.DB.prepare(`SELECT id, student_id, start_date, end_date, status,
      last_generation_key FROM study_plans WHERE id = ? AND student_id = ?`).bind(plan.id, plan.student_id).first();
    if (!current || current.status !== "active" || current.start_date !== plan.week_start ||
        current.end_date !== plan.week_end) return json({ error: "plan_not_current" }, 409);
    if (current.last_generation_key === p.generation_key) return json({ id: plan.id, idempotent: true });
    const duplicateKey = await env.DB.prepare(`SELECT id FROM study_plans
      WHERE last_generation_key = ? AND id != ? LIMIT 1`).bind(p.generation_key, plan.id).first();
    if (duplicateKey) return json({ error: "generation_key_conflict" }, 409);

    const updatePlan = env.DB.prepare(`UPDATE study_plans SET generation_notes = ?, goal_summary_json = ?,
      last_generation_key = ?, last_generation_token = ?, updated_at = datetime('now')
      WHERE id = ? AND student_id = ? AND status = 'active' AND start_date = ? AND end_date = ?
        AND last_generation_key IS ? AND last_generation_key IS NOT ?
        AND EXISTS (SELECT 1 FROM students s WHERE s.id = study_plans.student_id
          AND s.archived_at IS NULL AND s.planner_revision = ? AND EXISTS (SELECT 1 FROM parent_student_links l
            JOIN parents parent ON parent.id = l.parent_id WHERE l.student_id = s.id
              AND parent.user_id = ?))`)
      .bind(plan.generation_notes, JSON.stringify(plan.goal_summary), p.generation_key, p.command_token,
        plan.id, plan.student_id,
        plan.week_start, plan.week_end, p.expected_generation_key, p.generation_key, plan.input_revision, plan.actor_id);
    const deletePending = env.DB.prepare(`DELETE FROM study_tasks WHERE study_plan_id = ? AND status = 'pending'
      AND EXISTS (SELECT 1 FROM study_plans sp WHERE sp.id = study_tasks.study_plan_id
        AND sp.last_generation_token = ? AND sp.last_generation_key = ?)`)
      .bind(plan.id, p.command_token, p.generation_key);
    const inserts = tasks.map((task) => env.DB.prepare(`INSERT INTO study_tasks
      (id, study_plan_id, subject_id, curriculum_topic_id, reason_code, title, task_type,
       scheduled_start, scheduled_end, estimated_minutes, priority, method, description, ai_reason, ai_status,
       learning_unit_id,learning_unit_version_id,completion_policy,content_snapshot_hash)
      SELECT ?, sp.id, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM study_plans sp
      WHERE sp.id = ? AND sp.student_id = ? AND sp.status = 'active'
        AND sp.last_generation_token = ? AND sp.last_generation_key = ?`)
      .bind(task.id, task.subject_id, task.topic_id, task.reason_code, task.title.trim(),task.task_type??"study",
        task.scheduled_start, task.scheduled_end, task.planned_minutes, task.priority,
        task.method, task.description.trim(), task.ai_reason.trim(), task.ai_status,
        task.learning_unit_id??null,task.learning_unit_version_id??null,task.completion_policy??"legacy_self_report",task.content_snapshot_hash??null,
        plan.id, plan.student_id, p.command_token, p.generation_key));
    const results = await env.DB.batch([updatePlan, deletePending, ...inserts]);
    if (results[0].meta.changes < 1) {
      const latest = await env.DB.prepare(`SELECT last_generation_key FROM study_plans WHERE id = ?`)
        .bind(plan.id).first();
      if (latest?.last_generation_key === p.generation_key) return json({ id: plan.id, idempotent: true });
      return json({ error: "planner_inputs_changed" }, 409);
    }
    if (results.slice(2).some((result) => result.meta.changes < 1)) {
      return json({ error: "plan_write_incomplete" }, 503);
    }
    return json({ id: plan.id, task_count: tasks.length, generation_key: p.generation_key });
  }

  const insertPlan = env.DB.prepare(`INSERT INTO study_plans (id, student_id, title, status, start_date, end_date,
    ai_generated, generation_notes, goal_summary_json) SELECT ?, s.id, ?, 'active', ?, ?, 0, ?, ? FROM students s
    WHERE s.id = ? AND s.archived_at IS NULL AND s.planner_revision = ? AND EXISTS
      (SELECT 1 FROM parent_student_links l JOIN parents p ON p.id = l.parent_id
       WHERE l.student_id = s.id AND p.user_id = ?)
    AND NOT EXISTS (SELECT 1 FROM study_plans active WHERE active.student_id = s.id AND active.status = 'active'
      AND active.start_date <= ? AND active.end_date >= ?)`)
    .bind(plan.id, plan.title, plan.week_start, plan.week_end, plan.generation_notes,
      JSON.stringify(plan.goal_summary),
      plan.student_id, plan.input_revision, plan.actor_id, plan.week_end, plan.week_start);
  const inserts = tasks.map((task) => env.DB.prepare(`INSERT INTO study_tasks
    (id, study_plan_id, subject_id, curriculum_topic_id, reason_code, title, task_type,
     scheduled_start, scheduled_end, estimated_minutes, priority, method, description, ai_reason, ai_status,
     learning_unit_id,learning_unit_version_id,completion_policy,content_snapshot_hash)
    SELECT ?, sp.id, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM study_plans sp
    WHERE sp.id = ? AND sp.student_id = ? AND sp.status = 'active'`)
    .bind(task.id, task.subject_id, task.topic_id, task.reason_code, task.title.trim(),task.task_type??"study",
      task.scheduled_start, task.scheduled_end, task.planned_minutes, task.priority,
      task.method, task.description.trim(), task.ai_reason.trim(), task.ai_status,
      task.learning_unit_id??null,task.learning_unit_version_id??null,task.completion_policy??"legacy_self_report",task.content_snapshot_hash??null,
      plan.id, plan.student_id));
  const results = await env.DB.batch([insertPlan, ...inserts]);
  if (results[0].meta.changes < 1) return json({ error: "planner_inputs_changed_or_active_plan_exists" }, 409);
  if (results.slice(1).some((result) => result.meta.changes < 1)) return json({ error: "plan_write_incomplete" }, 503);
  return json({ id: plan.id, task_count: tasks.length }, 201);
}
