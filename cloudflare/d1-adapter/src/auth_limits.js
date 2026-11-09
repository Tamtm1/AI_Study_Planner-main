import { input, json } from "./http.js";

export async function handleAuthLimitCommand(request, env, path) {
  if (request.method !== "POST" || path !== "/internal/auth/attempt") return null;
  const p = await input(request);
  if (!p || !["login", "register", "forgot", "reset", "change"].includes(p.kind) || !/^[0-9a-f]{64}$/.test(p.bucket_key ?? "")) {
    return json({ error: "invalid_input" }, 400);
  }
  const configured = Number(p.kind === "login" ? env.LOGIN_REQUEST_LIMIT : p.kind === "register" ? env.REGISTER_REQUEST_LIMIT : env.RECOVERY_REQUEST_LIMIT);
  const limit = Number.isInteger(configured) && configured >= 1 && configured <= 100 ? configured : p.kind === "login" ? 30 : p.kind === "register" ? 20 : 10;
  const now = Math.floor(Date.now() / 1000);
  const start = Math.floor(now / 900) * 900;
  const results = await env.DB.batch([
    env.DB.prepare("DELETE FROM auth_attempt_buckets WHERE expires_at <= ?").bind(now),
    env.DB.prepare(`INSERT INTO auth_attempt_buckets(bucket_key, window_start, attempts, expires_at)
      VALUES (?, ?, 1, ?) ON CONFLICT(bucket_key, window_start) DO UPDATE SET attempts = attempts + 1
      WHERE attempts < ? RETURNING attempts`).bind(p.bucket_key, start, start + 900, limit),
  ]);
  if (!results[1].results.length) return json({ error: "AUTH_RATE_LIMITED", retry_after: start + 900 - now }, 429);
  return json({ allowed: true });
}
