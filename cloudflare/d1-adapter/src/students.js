import { input, json } from "./http.js";

const validStudent = (p) => p && typeof p.full_name === "string" && p.full_name.trim().length > 0 &&
  p.full_name.length <= 255 && Number.isInteger(p.grade) && p.grade >= 6 && p.grade <= 9 &&
  typeof p.timezone === "string" && p.timezone.length > 0 && p.timezone.length <= 64;

export async function handleStudentCommand(request, env, path) {
  if (request.method !== "POST" || !path.startsWith("/internal/students/")) return null;
  const p = await input(request);
  if (path === "/internal/students/create") {
    if (!validStudent(p) || !p.id || !p.user_id || !p.link_id || !p.actor_id || !p.hashed_password) return json({ error: "invalid_input" }, 400);
    const parent = await env.DB.prepare(`SELECT p.id FROM parents p JOIN users u ON u.id = p.user_id
      WHERE p.user_id = ? AND u.is_active = 1`).bind(p.actor_id).first();
    if (!parent) return json({ error: "forbidden" }, 403);
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO users (id, email, hashed_password, full_name, role, is_active)
        VALUES (?, ?, ?, ?, 'student', 0)`)
        .bind(p.user_id, `child-${p.id}@accounts.invalid`, p.hashed_password, p.full_name.trim()),
      env.DB.prepare(`INSERT INTO students (id, user_id, grade, school_name, display_name, timezone, account_provisioned)
        VALUES (?, ?, ?, ?, ?, ?, 0)`)
        .bind(p.id, p.user_id, p.grade, p.school_name ?? null, p.full_name.trim(), p.timezone),
      env.DB.prepare("INSERT INTO parent_student_links (id, parent_id, student_id) VALUES (?, ?, ?)")
        .bind(p.link_id, parent.id, p.id),
      env.DB.prepare("INSERT INTO student_settings (student_id) VALUES (?)").bind(p.id),
    ]);
    return json({ id: p.id }, 201);
  }
  if (path === "/internal/students/list") {
    if (!p?.actor_id) return json({ error: "invalid_input" }, 400);
    const rows = await env.DB.prepare(`SELECT s.id, s.display_name AS full_name, s.grade, s.timezone,
      s.school_name, s.account_provisioned AS has_login, s.created_at
      FROM students s JOIN parent_student_links l ON l.student_id = s.id
      JOIN parents parent ON parent.id = l.parent_id
      WHERE parent.user_id = ? AND s.archived_at IS NULL ORDER BY s.created_at, s.id`)
      .bind(p.actor_id).all();
    return json({ students: rows.results });
  }
  if (path === "/internal/students/get") {
    if (!p?.id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
    const row = await env.DB.prepare(`SELECT s.id, s.display_name AS full_name, s.grade, s.timezone,
      s.school_name, s.account_provisioned AS has_login, s.created_at
      FROM students s WHERE s.id = ? AND s.archived_at IS NULL AND
      (s.user_id = ? OR EXISTS (SELECT 1 FROM parent_student_links l
      JOIN parents parent ON parent.id = l.parent_id WHERE l.student_id = s.id AND parent.user_id = ?))`)
      .bind(p.id, p.actor_id, p.actor_id).first();
    return row ? json(row) : json({ error: "not_found" }, 404);
  }
  if (path === "/internal/students/get-by-user") {
    if (!p?.actor_id) return json({ error: "invalid_input" }, 400);
    const row = await env.DB.prepare(`SELECT s.id, s.display_name AS full_name, s.grade, s.timezone,
      s.school_name, s.account_provisioned AS has_login, s.created_at
      FROM students s WHERE s.user_id = ? AND s.archived_at IS NULL`).bind(p.actor_id).first();
    return row ? json(row) : json({ error: "not_found" }, 404);
  }
  if (path === "/internal/students/update") {
    if (!validStudent(p) || !p.id || !p.actor_id) return json({ error: "invalid_input" }, 400);
    const current = await env.DB.prepare(`SELECT s.grade FROM students s JOIN parent_student_links l ON l.student_id = s.id
      JOIN parents parent ON parent.id = l.parent_id WHERE s.id = ? AND s.archived_at IS NULL AND parent.user_id = ?`)
      .bind(p.id, p.actor_id).first();
    if (!current) return json({ error: "not_found" }, 404);
    if (p.grade !== current.grade) {
      const linked = await env.DB.prepare(`SELECT 1 WHERE EXISTS (SELECT 1 FROM student_subjects WHERE student_id = ?)
        OR EXISTS (SELECT 1 FROM goals WHERE student_id = ? AND subject_id IS NOT NULL)
        OR EXISTS (SELECT 1 FROM school_schedules WHERE student_id = ? AND subject_id IS NOT NULL)
        OR EXISTS (SELECT 1 FROM extra_classes WHERE student_id = ? AND subject_id IS NOT NULL)`)
        .bind(p.id, p.id, p.id, p.id).first();
      if (linked) return json({ error: "grade_change_requires_clearing_subjects" }, 409);
    }
    const result = await env.DB.batch([
      env.DB.prepare(`UPDATE students SET display_name = ?, grade = ?, timezone = ?, school_name = ?, updated_at = datetime('now')
        WHERE id = ? AND archived_at IS NULL AND EXISTS (SELECT 1 FROM parent_student_links l
        JOIN parents parent ON parent.id = l.parent_id WHERE l.student_id = students.id AND parent.user_id = ?)`)
        .bind(p.full_name.trim(), p.grade, p.timezone, p.school_name ?? null, p.id, p.actor_id),
      env.DB.prepare(`UPDATE users SET full_name = ?, updated_at = datetime('now') WHERE id =
        (SELECT user_id FROM students WHERE id = ? AND archived_at IS NULL AND EXISTS
        (SELECT 1 FROM parent_student_links l JOIN parents parent ON parent.id = l.parent_id
        WHERE l.student_id = students.id AND parent.user_id = ?))`)
        .bind(p.full_name.trim(), p.id, p.actor_id),
    ]);
    return result[0].meta.changes ? json({ id: p.id }) : json({ error: "not_found" }, 404);
  }
  if (path === "/internal/students/archive") {
    if (!p?.id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
    const result = await env.DB.batch([
      env.DB.prepare(`UPDATE students SET archived_at = datetime('now'), updated_at = datetime('now')
        WHERE id = ? AND archived_at IS NULL AND EXISTS (SELECT 1 FROM parent_student_links l
        JOIN parents parent ON parent.id = l.parent_id WHERE l.student_id = students.id AND parent.user_id = ?)`)
        .bind(p.id, p.actor_id),
      env.DB.prepare(`UPDATE users SET is_active = 0, updated_at = datetime('now') WHERE id =
        (SELECT user_id FROM students s WHERE s.id = ? AND s.archived_at IS NOT NULL
        AND EXISTS (SELECT 1 FROM parent_student_links l JOIN parents parent ON parent.id = l.parent_id
        WHERE l.student_id = s.id AND parent.user_id = ?))`).bind(p.id, p.actor_id),
      env.DB.prepare(`UPDATE refresh_sessions SET revoked_at = datetime('now')
        WHERE user_id = (SELECT s.user_id FROM students s WHERE s.id = ? AND s.archived_at IS NOT NULL
        AND EXISTS (SELECT 1 FROM parent_student_links l JOIN parents parent ON parent.id = l.parent_id
        WHERE l.student_id = s.id AND parent.user_id = ?)) AND revoked_at IS NULL`).bind(p.id, p.actor_id),
    ]);
    return result[0].meta.changes ? json({ id: p.id }) : json({ error: "not_found" }, 404);
  }
  if (path === "/internal/students/provision-account") {
    if (!p?.id || !p?.actor_id || !p?.email || !p?.hashed_password) return json({ error: "invalid_input" }, 400);
    const child = await env.DB.prepare(`SELECT s.account_provisioned FROM students s
      JOIN parent_student_links l ON l.student_id = s.id JOIN parents parent ON parent.id = l.parent_id
      WHERE s.id = ? AND s.archived_at IS NULL AND parent.user_id = ?`).bind(p.id, p.actor_id).first();
    if (!child) return json({ error: "not_found" }, 404);
    if (child.account_provisioned) return json({ error: "account_already_enabled" }, 409);
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ? COLLATE NOCASE").bind(p.email).first();
    if (existing) return json({ error: "email_exists" }, 409);
    const result = await env.DB.batch([
      env.DB.prepare(`UPDATE users SET email = ?, hashed_password = ?, is_active = 1, updated_at = datetime('now')
        WHERE id = (SELECT s.user_id FROM students s WHERE s.id = ? AND s.account_provisioned = 0
        AND s.archived_at IS NULL AND EXISTS (SELECT 1 FROM parent_student_links l
        JOIN parents parent ON parent.id = l.parent_id WHERE l.student_id = s.id AND parent.user_id = ?))
        AND is_active = 0`)
        .bind(p.email.toLowerCase(), p.hashed_password, p.id, p.actor_id),
      env.DB.prepare(`UPDATE students SET account_provisioned = 1, updated_at = datetime('now')
        WHERE id = ? AND account_provisioned = 0 AND archived_at IS NULL
        AND EXISTS (SELECT 1 FROM users u WHERE u.id = students.user_id AND u.is_active = 1 AND u.email = ?)`)
        .bind(p.id, p.email.toLowerCase()),
    ]);
    return result[0].meta.changes >= 1 && result[1].meta.changes >= 1
      ? json({ id: p.id }) : json({ error: "not_found_or_provisioned" }, 409);
  }
  if (path === "/internal/students/account" || path === "/internal/students/reset-password") {
    if (!p?.id || !p?.actor_id || (path.endsWith("reset-password") && !p.hashed_password)) return json({ error: "invalid_input" }, 400);
    const child = await env.DB.prepare(`SELECT u.email, s.account_provisioned FROM students s
      JOIN users u ON u.id = s.user_id JOIN parent_student_links l ON l.student_id = s.id
      JOIN parents parent ON parent.id = l.parent_id JOIN users owner ON owner.id = parent.user_id
      WHERE s.id = ? AND s.archived_at IS NULL AND parent.user_id = ? AND owner.is_active = 1`)
      .bind(p.id, p.actor_id).first();
    if (!child) return json({ error: "not_found" }, 404);
    if (!child.account_provisioned) return json({ error: "account_not_enabled" }, 409);
    if (path.endsWith("/account")) return json({ email: child.email });
    const ownedUser = `SELECT s.user_id FROM students s WHERE s.id = ? AND s.account_provisioned = 1
      AND s.archived_at IS NULL AND EXISTS (SELECT 1 FROM parent_student_links l
      JOIN parents parent ON parent.id = l.parent_id JOIN users owner ON owner.id = parent.user_id
      WHERE l.student_id = s.id AND parent.user_id = ? AND owner.is_active = 1)`;
    const result = await env.DB.batch([
      env.DB.prepare(`UPDATE users SET hashed_password = ?, updated_at = datetime('now')
        WHERE id = (${ownedUser}) AND is_active = 1 AND role = 'student'`)
        .bind(p.hashed_password, p.id, p.actor_id),
      env.DB.prepare(`UPDATE refresh_sessions SET revoked_at = datetime('now')
        WHERE user_id = (${ownedUser}) AND revoked_at IS NULL`).bind(p.id, p.actor_id),
    ]);
    return result[0].meta.changes >= 1 ? json({ id: p.id }) : json({ error: "not_found" }, 404);
  }
  return null;
}
