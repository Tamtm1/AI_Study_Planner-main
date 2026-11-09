import { input, json } from "./http.js";

export async function handleSessionCommand(request, env, path) {
  if (request.method !== "POST") return null;
  if (path === "/internal/auth/session/create") {
    const p = await input(request);
    if (!p?.id || !p?.user_id || !p?.token_hash || !Number.isInteger(p.expires_at) || !Number.isInteger(p.auth_version)) return json({ error: "invalid_input" }, 400);
    const result = await env.DB.prepare(`INSERT INTO refresh_sessions (id, user_id, token_hash, expires_at, auth_version)
      SELECT ?, id, ?, ?, auth_version FROM users WHERE id = ? AND is_active = 1 AND ? > unixepoch() AND auth_version = ?`)
      .bind(p.id, p.token_hash, p.expires_at, p.user_id, p.expires_at, p.auth_version).run();
    return result.meta.changes ? json({ id: p.id }, 201) : json({ error: "inactive_user" }, 403);
  }
  if (path === "/internal/auth/session/rotate") {
    const p = await input(request);
    if (!p?.old_id || !p?.new_id || !p?.user_id || !p?.old_hash || !p?.new_hash || !Number.isInteger(p.expires_at) || !Number.isInteger(p.auth_version)) return json({ error: "invalid_input" }, 400);
    const result = await env.DB.batch([
      env.DB.prepare(`UPDATE refresh_sessions SET revoked_at = datetime('now'), replaced_by = ?
        WHERE id = ? AND user_id = ? AND token_hash = ? AND revoked_at IS NULL AND expires_at > unixepoch()
        AND auth_version = ? AND EXISTS (SELECT 1 FROM users WHERE id = ? AND is_active = 1 AND auth_version = ?)`)
        .bind(p.new_id, p.old_id, p.user_id, p.old_hash, p.auth_version, p.user_id, p.auth_version),
      env.DB.prepare(`INSERT INTO refresh_sessions (id, user_id, token_hash, expires_at, auth_version)
        SELECT ?, user_id, ?, ?, auth_version FROM refresh_sessions
        WHERE id = ? AND user_id = ? AND token_hash = ? AND replaced_by = ? AND revoked_at IS NOT NULL
          AND auth_version = ? AND EXISTS (SELECT 1 FROM users u WHERE u.id = refresh_sessions.user_id
            AND u.is_active = 1 AND u.auth_version = refresh_sessions.auth_version)`)
        .bind(p.new_id, p.new_hash, p.expires_at, p.old_id, p.user_id, p.old_hash, p.new_id, p.auth_version),
    ]);
    return result[0].meta.changes >= 1 && result[1].meta.changes >= 1
      ? json({ id: p.new_id }) : json({ error: "invalid_refresh_session" }, 401);
  }
  if (path === "/internal/auth/session/revoke") {
    const p = await input(request);
    if (!p?.id || !p?.user_id || !p?.token_hash) return json({ error: "invalid_input" }, 400);
    await env.DB.prepare(`UPDATE refresh_sessions SET revoked_at = datetime('now')
      WHERE id = ? AND user_id = ? AND token_hash = ? AND revoked_at IS NULL`)
      .bind(p.id, p.user_id, p.token_hash).run();
    return json({ status: "revoked" });
  }
  return null;
}
