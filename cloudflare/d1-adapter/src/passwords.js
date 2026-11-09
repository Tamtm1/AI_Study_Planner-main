import { input, json } from "./http.js";

export async function handlePasswordCommand(request, env, path) {
  if (request.method !== "POST" || !path.startsWith("/internal/auth/password/")) return null;
  const p = await input(request);
  if (path.endsWith("/create-reset")) {
    if (!p?.id || !p?.user_id || !/^[0-9a-f]{64}$/.test(p.token_hash ?? "") ||
        !Number.isInteger(p.expires_at)) return json({ error: "invalid_input" }, 400);
    const result = await env.DB.batch([
      env.DB.prepare("DELETE FROM password_reset_tokens WHERE expires_at <= unixepoch()"),
      env.DB.prepare(`UPDATE password_reset_tokens SET used_at = datetime('now') WHERE user_id = ? AND used_at IS NULL`)
        .bind(p.user_id),
      env.DB.prepare(`INSERT INTO password_reset_tokens(id,user_id,token_hash,expires_at)
        SELECT ?, id, ?, ? FROM users WHERE id = ? AND role = 'parent' AND is_active = 1
          AND ? > unixepoch() AND ? <= unixepoch() + 3600`)
        .bind(p.id, p.token_hash, p.expires_at, p.user_id, p.expires_at, p.expires_at),
    ]);
    return result[2].meta.changes >= 1 ? json({ id: p.id }) : json({ error: "not_found" }, 404);
  }
  if (path.endsWith("/reset")) {
    if (!/^[0-9a-f]{64}$/.test(p?.token_hash ?? "") || !p.hashed_password) return json({ error: "invalid_input" }, 400);
    // The password trigger revokes every session/reset link in the same transaction.
    const result = await env.DB.prepare(`UPDATE users SET hashed_password = ?, updated_at = datetime('now')
      WHERE role = 'parent' AND is_active = 1 AND id IN
        (SELECT user_id FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > unixepoch())`)
      .bind(p.hashed_password, p.token_hash).run();
    return result.meta.changes >= 1 ? json({ changed: true }) : json({ error: "invalid_reset_link" }, 400);
  }
  if (path.endsWith("/change")) {
    if (!p?.actor_id || !p.expected_hash || !p.hashed_password) return json({ error: "invalid_input" }, 400);
    const result = await env.DB.prepare(`UPDATE users SET hashed_password = ?, updated_at = datetime('now')
      WHERE id = ? AND is_active = 1 AND hashed_password = ?`)
      .bind(p.hashed_password, p.actor_id, p.expected_hash).run();
    return result.meta.changes >= 1 ? json({ changed: true }) : json({ error: "password_changed" }, 409);
  }
  return null;
}
