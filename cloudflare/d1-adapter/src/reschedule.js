import { input, json } from "./http.js";
import { markOverdue } from "./overdue.js";

export async function handleRescheduleCommand(request, env, path) {
  if (request.method !== "POST" || !["/internal/tasks/context", "/internal/tasks/reschedule"].includes(path)) return null;
  const p = await input(request);
  if (!p?.task_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
  const task = await env.DB.prepare(`SELECT t.id, t.status, t.estimated_minutes,t.completion_policy,t.subject_id,t.task_type, sp.student_id,
    sp.start_date AS week_start, sp.end_date AS week_end, s.timezone
    FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id JOIN students s ON s.id = sp.student_id
    WHERE t.id = ? AND sp.status = 'active' AND s.archived_at IS NULL AND EXISTS
      (SELECT 1 FROM parent_student_links l JOIN parents parent ON parent.id = l.parent_id
       WHERE l.student_id = s.id AND parent.user_id = ?)`)
    .bind(p.task_id, p.actor_id).first();
  if (!task) return json({ error: "not_found" }, 404);
  if (path.endsWith("/context")) {
    await markOverdue(env, task.student_id);
    const current = await env.DB.prepare("SELECT status FROM study_tasks WHERE id = ?").bind(task.id).first();
    return json({ ...task, status: current.status });
  }
  if (!/^[0-9a-f-]{36}$/i.test(p.event_id ?? "") || !Number.isSafeInteger(p.input_revision) ||
      ![p.scheduled_start, p.scheduled_end].every(value => typeof value === "string" && /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) && Number.isFinite(Date.parse(value))) ||
      Date.parse(p.scheduled_start) <= Date.now() ||
      Date.parse(p.scheduled_end) - Date.parse(p.scheduled_start) !== task.estimated_minutes * 60_000 ||
      p.scheduled_start.slice(0, 10) < task.week_start || p.scheduled_end.slice(0, 10) > task.week_end) {
    return json({ error: "invalid_input" }, 400);
  }
  const prior = await env.DB.prepare("SELECT task_id,status FROM task_histories WHERE idempotency_key = ?").bind(p.event_id).first();
  if (prior) return prior.task_id === task.id && prior.status === "rescheduled"
    ? json({ task_id: task.id, status: task.status, idempotent: true }) : json({ error: "event_id_conflict" }, 409);
  if (task.completion_policy !== 'legacy_self_report') {
    const settings = await env.DB.prepare('SELECT max_daily_sessions,max_new_units_per_subject_per_day FROM student_settings WHERE student_id=?').bind(task.student_id).first();
    const localDate = instant => {
      const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone:task.timezone,year:'numeric',month:'2-digit',day:'2-digit' })
        .formatToParts(new Date(instant)).map(p=>[p.type,p.value]));
      return `${parts.year}-${parts.month}-${parts.day}`;
    };
    const targetDay = localDate(p.scheduled_start);
    const all = (await env.DB.prepare(`SELECT t.subject_id,t.task_type,t.scheduled_start,t.scheduled_end FROM study_tasks t
      JOIN study_plans sp ON sp.id=t.study_plan_id WHERE sp.student_id=? AND t.id!=?
      AND (sp.status IN ('active','completed') OR (sp.status='archived' AND t.status='completed'))
      AND t.status IN ('pending','in_progress','completed')`).bind(task.student_id,task.id).all()).results;
    const day=all.filter(t=>localDate(t.scheduled_start)===targetDay);
    if(task.task_type!=='review'&&day.filter(t=>t.task_type!=='review').length>=(settings?.max_daily_sessions??3))return json({error:'daily_session_limit'},409);
    if(task.task_type!=='review'&&day.filter(t=>t.task_type!=='review'&&t.subject_id===task.subject_id).length>=(settings?.max_new_units_per_subject_per_day??1))return json({error:'daily_subject_limit'},409);
    const start=Date.parse(p.scheduled_start),end=Date.parse(p.scheduled_end);
    if(day.some(t=>start<Date.parse(t.scheduled_end)+600000&&end>Date.parse(t.scheduled_start)-600000))return json({error:'minimum_break_required'},409);
    const before=day.filter(t=>Date.parse(t.scheduled_end)<=start).sort((a,b)=>Date.parse(b.scheduled_end)-Date.parse(a.scheduled_end))[0];
    const after=day.filter(t=>Date.parse(t.scheduled_start)>=end).sort((a,b)=>Date.parse(a.scheduled_start)-Date.parse(b.scheduled_start))[0];
    if(task.task_type!=='review'&&[before,after].some(t=>t?.subject_id===task.subject_id&&t.task_type!=='review'))return json({error:'consecutive_subject_sessions'},409);
  }
  const token = crypto.randomUUID();
  const results = await env.DB.batch([
    env.DB.prepare(`UPDATE study_tasks SET scheduled_start = ?, scheduled_end = ?, status = 'pending',
      started_at = NULL, last_mutation_token = ?, updated_at = datetime('now')
      WHERE id = ? AND status IN ('pending','missed') AND NOT EXISTS
        (SELECT 1 FROM learning_attempts a WHERE a.task_id=study_tasks.id AND a.state IN ('in_progress','submitted','graded')) AND EXISTS
        (SELECT 1 FROM study_plans sp JOIN students s ON s.id = sp.student_id
         WHERE sp.id = study_tasks.study_plan_id AND sp.status = 'active' AND s.archived_at IS NULL
           AND s.planner_revision = ? AND EXISTS (SELECT 1 FROM parent_student_links l
             JOIN parents parent ON parent.id = l.parent_id WHERE l.student_id = s.id AND parent.user_id = ?))`)
      .bind(p.scheduled_start, p.scheduled_end, token, task.id, p.input_revision, p.actor_id),
    env.DB.prepare(`INSERT INTO task_histories(id,task_id,student_id,status,idempotency_key,command_token,feedback_note)
      SELECT ?, t.id, sp.student_id, 'rescheduled', ?, ?, 'Phụ huynh dời phiên trong tuần'
      FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id
      WHERE t.id = ? AND t.last_mutation_token = ?`)
      .bind(p.event_id, p.event_id, token, task.id, token),
  ]);
  if (results[0].meta.changes < 1) {
    const recorded = await env.DB.prepare("SELECT task_id,status FROM task_histories WHERE idempotency_key = ?").bind(p.event_id).first();
    if (recorded?.task_id === task.id && recorded.status === "rescheduled") return json({ task_id: task.id, status: "pending", idempotent: true });
    return json({ error: "planner_inputs_changed" }, 409);
  }
  return json({ task_id: task.id, status: "pending", idempotent: false });
}
