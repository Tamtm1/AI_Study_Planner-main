import { input, json } from "./http.js";
import { handleSessionCommand } from "./sessions.js";
import { handlePasswordCommand } from "./passwords.js";
import { handleStudentCommand } from "./students.js";
import { handleCatalogCommand } from "./catalog.js";
import { handleScheduleCommand } from "./schedules.js";
import { handlePlanCommand } from "./plans.js";
import { handleTaskCommand } from "./tasks.js";
import { handleRescheduleCommand } from "./reschedule.js";
import { handleDashboardCommand } from "./dashboard.js";
import { handleAiQuotaCommand } from "./ai_quota.js";
import { handleAuthLimitCommand } from "./auth_limits.js";
import { handleLearningCommand } from "./learning.js";
import { checkDatabase, requiredMigration } from "./health.js";

export async function handle(request, env) {
  if (!env.GATEWAY_SECRET || request.headers.get("x-gateway-secret") !== env.GATEWAY_SECRET) {
    return json({ error: "unauthorized" }, 401);
  }
  const path = new URL(request.url).pathname;
  const method = request.method;
  try {
    const authLimitResult = await handleAuthLimitCommand(request, env, path);
    if (authLimitResult) return authLimitResult;
    const sessionResult = await handleSessionCommand(request, env, path);
    if (sessionResult) return sessionResult;
    const passwordResult = await handlePasswordCommand(request, env, path);
    if (passwordResult) return passwordResult;
    const studentResult = await handleStudentCommand(request, env, path);
    if (studentResult) return studentResult;
    const catalogResult = await handleCatalogCommand(request, env, path);
    if (catalogResult) return catalogResult;
    const scheduleResult = await handleScheduleCommand(request, env, path);
    if (scheduleResult) return scheduleResult;
    const learningResult = await handleLearningCommand(request, env, path);
    if (learningResult) return learningResult;
    const planResult = await handlePlanCommand(request, env, path);
    if (planResult) return planResult;
    const rescheduleResult = await handleRescheduleCommand(request, env, path);
    if (rescheduleResult) return rescheduleResult;
    const taskResult = await handleTaskCommand(request, env, path);
    if (taskResult) return taskResult;
    const dashboardResult = await handleDashboardCommand(request, env, path);
    if (dashboardResult) return dashboardResult;
    const aiQuotaResult = await handleAiQuotaCommand(request, env, path);
    if (aiQuotaResult) return aiQuotaResult;
    if (path === "/health" && method === "GET") {
      await checkDatabase(env.DB);
      return json({ status: "ok", schema_version: requiredMigration.slice(0, 4) });
    }
    if (path === "/internal/users/register" && method === "POST") {
      const p = await input(request);
      if (!p?.id || !p?.email || !p?.hashed_password || !p?.full_name || p.role !== "parent" || !p.profile_id) return json({ error: "invalid_input" }, 400);
      const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ? COLLATE NOCASE").bind(p.email).first();
      if (existing) return json({ error: "email_exists" }, 409);
      const profile = env.DB.prepare("INSERT INTO parents (id, user_id) VALUES (?, ?)").bind(p.profile_id, p.id);
      await env.DB.batch([
        env.DB.prepare("INSERT INTO users (id, email, hashed_password, full_name, role) VALUES (?, ?, ?, ?, ?)").bind(p.id, p.email.toLowerCase(), p.hashed_password, p.full_name, p.role),
        profile,
      ]);
      return json({ id: p.id }, 201);
    }
    if (path === "/internal/users/by-email" && method === "POST") {
      const p = await input(request);
      if (!p?.email) return json({ error: "invalid_input" }, 400);
      const row = await env.DB.prepare("SELECT id, email, hashed_password, full_name, role, is_active, auth_version, created_at FROM users WHERE email = ? COLLATE NOCASE").bind(p.email).first();
      return row ? json(row) : json({ error: "not_found" }, 404);
    }
    if (path === "/internal/users/by-id" && method === "POST") {
      const p = await input(request);
      if (!p?.id) return json({ error: "invalid_input" }, 400);
      const row = await env.DB.prepare("SELECT id, email, full_name, phone, role, is_active, auth_version, created_at FROM users WHERE id = ?").bind(p.id).first();
      return row ? json(row) : json({ error: "not_found" }, 404);
    }
    if (path === "/internal/users/update-profile" && method === "POST") {
      const p = await input(request);
      if (!p?.actor_id || typeof p.update_full_name !== "boolean" || typeof p.update_phone !== "boolean" ||
          (p.update_full_name && (typeof p.full_name !== "string" || !p.full_name.trim() || p.full_name.length > 255)) ||
          (p.update_phone && p.phone !== null && (typeof p.phone !== "string" || p.phone.length > 30))) {
        return json({ error: "invalid_input" }, 400);
      }
      const updates = await env.DB.batch([
        env.DB.prepare(`UPDATE users SET full_name = CASE WHEN ? THEN ? ELSE full_name END,
          phone = CASE WHEN ? THEN ? ELSE phone END, updated_at = datetime('now')
          WHERE id = ? AND is_active = 1`)
          .bind(Number(p.update_full_name), p.full_name ?? null, Number(p.update_phone), p.phone ?? null, p.actor_id),
        env.DB.prepare(`UPDATE students SET display_name = ?, updated_at = datetime('now')
          WHERE user_id = ? AND archived_at IS NULL AND ? = 1
          AND EXISTS (SELECT 1 FROM users u WHERE u.id = students.user_id AND u.is_active = 1)`)
          .bind(p.full_name ?? null, p.actor_id, Number(p.update_full_name)),
      ]);
      if (updates[0].meta.changes < 1) return json({ error: "not_found" }, 404);
      const row = await env.DB.prepare("SELECT id, email, full_name, phone, role, is_active, created_at FROM users WHERE id = ?")
        .bind(p.actor_id).first();
      return json(row);
    }
    if (path === "/internal/goals/create" && method === "POST") {
      const p = await input(request);
      if (!p?.id || !p?.student_id || !p?.actor_id || !p?.title || !["low", "medium", "high", "critical"].includes(p.priority)) return json({ error: "invalid_input" }, 400);
      const result = await env.DB.prepare(`INSERT INTO goals (id, student_id, title, description, subject_id, priority, target_date, weekly_hours_target)
        SELECT ?, s.id, ?, ?, ?, ?, ?, ? FROM students s
        LEFT JOIN parent_student_links l ON l.student_id = s.id
        LEFT JOIN parents p ON p.id = l.parent_id
        WHERE s.id = ? AND s.archived_at IS NULL AND p.user_id = ? AND
        (? IS NULL OR EXISTS (SELECT 1 FROM student_subjects ss WHERE ss.student_id = s.id AND ss.subject_id = ?))
        LIMIT 1`).bind(p.id, p.title, p.description ?? null, p.subject_id ?? null, p.priority,
          p.target_date ?? null, p.weekly_hours_target ?? 5, p.student_id, p.actor_id,
          p.subject_id ?? null, p.subject_id ?? null).run();
      return result.meta.changes ? json({ id: p.id }, 201) : json({ error: "forbidden" }, 403);
    }
    if (path === "/internal/goals/list" && method === "POST") {
      const p = await input(request);
      if (!p?.student_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
      const allowed = await env.DB.prepare(`SELECT 1 FROM students s LEFT JOIN parent_student_links l ON l.student_id = s.id
        LEFT JOIN parents p ON p.id = l.parent_id WHERE s.id = ? AND s.archived_at IS NULL AND (s.user_id = ? OR p.user_id = ?) LIMIT 1`).bind(p.student_id, p.actor_id, p.actor_id).first();
      if (!allowed) return json({ error: "forbidden" }, 403);
      const rows = await env.DB.prepare("SELECT id, student_id, title, description, subject_id, priority, status, target_date, weekly_hours_target, created_at FROM goals WHERE student_id = ? ORDER BY created_at DESC, id DESC").bind(p.student_id).all();
      return json({ goals: rows.results });
    }
    if (path === "/internal/goals/get" && method === "POST") {
      const p = await input(request);
      if (!p?.goal_id || !p?.student_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
      const row = await env.DB.prepare(`SELECT g.id, g.student_id, g.title, g.description, g.subject_id, g.priority, g.status, g.target_date, g.weekly_hours_target, g.created_at
        FROM goals g JOIN students s ON s.id = g.student_id
        LEFT JOIN parent_student_links l ON l.student_id = s.id
        LEFT JOIN parents parent ON parent.id = l.parent_id
        WHERE g.id = ? AND g.student_id = ? AND s.archived_at IS NULL AND (s.user_id = ? OR parent.user_id = ?) LIMIT 1`).bind(p.goal_id, p.student_id, p.actor_id, p.actor_id).first();
      return row ? json(row) : json({ error: "not_found" }, 404);
    }
    if (path === "/internal/goals/update" && method === "POST") {
      const p = await input(request);
      if (!p?.goal_id || !p?.student_id || !p?.actor_id || !p?.title || !["low", "medium", "high", "critical"].includes(p.priority)) return json({ error: "invalid_input" }, 400);
      const result = await env.DB.prepare(`UPDATE goals SET title = ?, description = ?, subject_id = ?, priority = ?, target_date = ?, weekly_hours_target = ?, updated_at = datetime('now')
        WHERE id = ? AND student_id = ? AND EXISTS
        (SELECT 1 FROM parent_student_links l JOIN parents p ON p.id = l.parent_id JOIN students s ON s.id = l.student_id WHERE l.student_id = goals.student_id AND s.archived_at IS NULL AND p.user_id = ?)
        AND (? IS NULL OR EXISTS (SELECT 1 FROM student_subjects ss WHERE ss.student_id = goals.student_id AND ss.subject_id = ?))`)
        .bind(p.title, p.description ?? null, p.subject_id ?? null, p.priority, p.target_date ?? null,
          p.weekly_hours_target ?? 5, p.goal_id, p.student_id, p.actor_id, p.subject_id ?? null, p.subject_id ?? null).run();
      return result.meta.changes ? json({ id: p.goal_id }) : json({ error: "not_found_or_forbidden" }, 404);
    }
    if (path === "/internal/goals/status" && method === "POST") {
      const p = await input(request);
      if (!p?.goal_id || !p?.student_id || !p?.actor_id || !["active", "completed", "cancelled"].includes(p.status)) {
        return json({ error: "invalid_input" }, 400);
      }
      const result = await env.DB.prepare(`UPDATE goals SET status = ?, updated_at = datetime('now')
        WHERE id = ? AND student_id = ? AND EXISTS
        (SELECT 1 FROM parent_student_links l JOIN parents parent ON parent.id = l.parent_id
          JOIN students s ON s.id = l.student_id
          WHERE l.student_id = goals.student_id AND s.archived_at IS NULL AND parent.user_id = ?)
        AND (? != 'active' OR subject_id IS NULL OR EXISTS
          (SELECT 1 FROM student_subjects ss WHERE ss.student_id = goals.student_id AND ss.subject_id = goals.subject_id))`)
        .bind(p.status, p.goal_id, p.student_id, p.actor_id, p.status).run();
      return result.meta.changes ? json({ id: p.goal_id, status: p.status }) : json({ error: "not_found_or_forbidden" }, 404);
    }
    if (path === "/internal/goals/delete" && method === "POST") {
      const p = await input(request);
      if (!p?.goal_id || !p?.student_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
      const result = await env.DB.prepare(`DELETE FROM goals WHERE id = ? AND student_id = ? AND EXISTS
        (SELECT 1 FROM parent_student_links l JOIN parents p ON p.id = l.parent_id JOIN students s ON s.id = l.student_id WHERE l.student_id = goals.student_id AND s.archived_at IS NULL AND p.user_id = ?)`).bind(p.goal_id, p.student_id, p.actor_id).run();
      return result.meta.changes ? json({ id: p.goal_id }) : json({ error: "not_found_or_forbidden" }, 404);
    }
    return json({ error: "not_found" }, 404);
  } catch (error) {
    for (const code of ["immutable_learning_content", "immutable_learning_assignment", "learning_attempt_version_pinned", "invalid_learning_assignment", "content_review_required", "append_only_mastery_evidence"]) {
      if (String(error).includes(code)) return json({ error: code }, 409);
    }
    if (String(error).includes("task_schedule_conflict")) return json({ error: "task_schedule_conflict" }, 409);
    for (const code of ["curriculum_variant_mismatch", "variant_has_active_tasks", "subject_has_active_tasks", "grade_has_active_tasks"]) {
      if (String(error).includes(code)) return json({ error: code }, code === "curriculum_variant_mismatch" ? 422 : 409);
    }
    if (String(error).includes("invalid_curriculum_assignment")) return json({ error: "invalid_curriculum_assignment" }, 422);
    if (String(error).includes("schedule_conflict") || String(error).includes("UNIQUE constraint failed") || String(error).includes("FOREIGN KEY constraint failed")) return json({ error: "conflict" }, 409);
    const failure = String(error);
    const category = failure.match(/no such (?:table|column|function): [A-Za-z_][\w.]*/)?.[0]
      ?? failure.match(/ambiguous column name: [\w.]+|too many SQL variables|too many terms in compound SELECT|near "\w+": syntax error|not authorized|ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint/)?.[0]
      ?? failure.match(/SQLITE_[A-Z_]+/)?.[0] ?? "database_error";
    console.error(JSON.stringify({ event: "d1_command_failed", command: path, category }));
    return json({ error: "database_error" }, 503);
  }
}

export default { fetch: handle };
