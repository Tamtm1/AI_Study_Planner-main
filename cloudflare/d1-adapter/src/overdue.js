// Read/mutation entry points reconcile elapsed pending sessions without a background daemon.
export async function markOverdue(env, studentId) {
  await env.DB.prepare(`UPDATE study_tasks SET status = 'missed', updated_at = datetime('now')
    WHERE status = 'pending' AND julianday(scheduled_end) < julianday('now')
      AND study_plan_id IN (SELECT id FROM study_plans WHERE student_id = ? AND status = 'active')`)
    .bind(studentId).run();
}
