import { input, json } from "./http.js";

const DEFAULT_DAILY_LIMIT = 10;

export async function handleAiQuotaCommand(request, env, path) {
  if (path !== "/internal/ai/quota/reserve" || request.method !== "POST") return null;
  const p = await input(request);
  if (!p?.student_id || !p?.actor_id || typeof p.student_id !== "string" || typeof p.actor_id !== "string") {
    return json({ error: "invalid_input" }, 400);
  }
  const owner = await env.DB.prepare(`SELECT 1 FROM students s
    JOIN parent_student_links l ON l.student_id = s.id
    JOIN parents parent ON parent.id = l.parent_id
    JOIN users u ON u.id = parent.user_id
    WHERE s.id = ? AND s.archived_at IS NULL AND u.id = ? AND u.is_active = 1 LIMIT 1`)
    .bind(p.student_id, p.actor_id).first();
  if (!owner) return json({ error: "not_found" }, 404);

  const configuredLimit = Number(env.GEMINI_DAILY_REQUEST_LIMIT);
  const limit = Number.isInteger(configuredLimit) && configuredLimit >= 1 && configuredLimit <= 100
    ? configuredLimit : DEFAULT_DAILY_LIMIT;
  const usageDate = new Date().toISOString().slice(0, 10);
  const result = await env.DB.prepare(`INSERT INTO gemini_parent_daily_quota (actor_id, usage_date, used_count)
    VALUES (?, ?, 1)
    ON CONFLICT(actor_id, usage_date) DO UPDATE SET used_count = used_count + 1
    WHERE used_count < ?`).bind(p.actor_id, usageDate, limit).run();
  return json({ allowed: result.meta.changes === 1 });
}
