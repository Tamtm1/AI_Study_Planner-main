export const requiredMigration = "0036_learning_review_and_timing_d1.sql";

export async function checkDatabase(db) {
  const migration = await db.prepare("SELECT name FROM d1_migrations WHERE name = ? LIMIT 1")
    .bind(requiredMigration).first();
  if (!migration) throw new Error("required_migration_missing");
  // Validate columns used by current commands even when these tables are empty.
  await db.prepare(`SELECT ct.curriculum_variant_id, ct.source_reference, ct.source_reviewed_on,
    ss.curriculum_variant_id, p.goal_summary_json, a.attempts, s.planner_revision,
    u.auth_version, h.command_token, t.last_mutation_token, r.token_hash,
    t.learning_unit_version_id,lv.content_hash,la.revision,la.review_status,la.timing_event_id,up.mastery_status,artifact.reservation_token
    FROM curriculum_topics ct, student_subjects ss, study_plans p, auth_attempt_buckets a,
      students s, users u, task_histories h, study_tasks t, password_reset_tokens r,
      learning_unit_versions lv,learning_attempts la,student_unit_progress up,ai_artifacts artifact LIMIT 0`).all();
}
