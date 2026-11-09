import { input, json } from "./http.js";

// Retain these catalog rows for existing data, but this release only supports English as Foreign Language 1.
const outOfScopeSubjectCodes = new Set(["FOREIGN_LANGUAGE_2", "ETHNIC_LANGUAGE"]);

const validSelection = (p) => p && (p.strength_level == null || Number.isInteger(p.strength_level) && p.strength_level >= 1 && p.strength_level <= 5) &&
  (p.target_level == null || Number.isInteger(p.target_level) && p.target_level >= 1 && p.target_level <= 5) &&
  (p.priority_override == null || Number.isInteger(p.priority_override) && p.priority_override >= 0 && p.priority_override <= 100);

async function canAccess(env, studentId, actorId, write = false) {
  const row = await env.DB.prepare(`SELECT 1 FROM students s WHERE s.id = ? AND s.archived_at IS NULL AND
    (${write ? "0" : "s.user_id = ?"} OR EXISTS (SELECT 1 FROM parent_student_links l
    JOIN parents p ON p.id = l.parent_id WHERE l.student_id = s.id AND p.user_id = ?)) LIMIT 1`)
    .bind(...(write ? [studentId, actorId] : [studentId, actorId, actorId])).first();
  return !!row;
}

export async function handleCatalogCommand(request, env, path) {
  if (request.method !== "POST") return null;
  if (!path.startsWith("/internal/catalog/") && !path.startsWith("/internal/student-subjects/")) return null;
  const p = await input(request);
  if (path === "/internal/catalog/subjects/list") {
    if (!Number.isInteger(p?.grade) || p.grade < 6 || p.grade > 9) return json({ error: "invalid_input" }, 400);
    const rows = await env.DB.prepare(`SELECT s.id, s.code, s.name, s.grade, s.catalog_category,
      s.curriculum_version, s.source_url, COUNT(ct.id) AS verified_topic_count
      FROM subjects s LEFT JOIN curriculum_topics ct ON ct.subject_id = s.id AND ct.grade = s.grade
        AND ct.review_status = 'verified' AND ct.curriculum_variant_id IS NULL
      WHERE s.grade = ? AND s.is_active = 1
      GROUP BY s.id, s.code, s.name, s.grade, s.catalog_category, s.curriculum_version, s.source_url
      ORDER BY CASE s.catalog_category WHEN 'required_subject' THEN 0 WHEN 'required_activity' THEN 1 ELSE 2 END,
      s.name, s.id`).bind(p.grade).all();
    return json({ subjects: rows.results });
  }
  if (path === "/internal/catalog/variants/list") {
    if (!Number.isInteger(p?.grade) || p.grade < 6 || p.grade > 9 || !p.subject_id) return json({ error: "invalid_input" }, 400);
    const rows = await env.DB.prepare(`SELECT v.id, v.code, v.name, v.source_url, v.source_reference,
      COUNT(ct.id) AS topic_count FROM curriculum_variants v JOIN subjects sub ON sub.id = v.subject_id
      LEFT JOIN curriculum_topics ct ON ct.curriculum_variant_id = v.id AND ct.review_status = 'verified'
      WHERE v.subject_id = ? AND sub.grade = ? AND sub.is_active = 1
      GROUP BY v.id ORDER BY v.code, v.id`).bind(p.subject_id, p.grade).all();
    return json({ variants: rows.results });
  }
  if (path === "/internal/catalog/topics/list") {
    if (!Number.isInteger(p?.grade) || p.grade < 6 || p.grade > 9 || !p.subject_id) return json({ error: "invalid_input" }, 400);
    const rows = await env.DB.prepare(`SELECT id, grade, subject_id, title, description, learning_objective,
      estimated_minutes, parent_topic_id, semester, order_index, curriculum_version, source_url, review_status,
      curriculum_variant_id, source_reference, source_reviewed_on
      FROM curriculum_topics WHERE grade = ? AND subject_id = ? AND review_status = 'verified'
        AND (curriculum_variant_id IS NULL OR curriculum_variant_id = ?)
      ORDER BY semester, order_index, id`)
      .bind(p.grade, p.subject_id, p.curriculum_variant_id ?? null).all();
    return json({ topics: rows.results });
  }
  if (path === "/internal/student-subjects/list") {
    if (!p?.student_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
    if (!await canAccess(env, p.student_id, p.actor_id)) return json({ error: "forbidden" }, 403);
    const rows = await env.DB.prepare(`SELECT ss.id, ss.student_id, ss.subject_id, sub.code, sub.name,
      sub.grade, ss.strength_level, ss.target_level, ss.is_weak_subject, ss.is_goal_subject,
      ss.priority_override, ss.curriculum_variant_id, v.name AS curriculum_variant_name
      FROM student_subjects ss JOIN subjects sub ON sub.id = ss.subject_id
      LEFT JOIN curriculum_variants v ON v.id = ss.curriculum_variant_id
      WHERE ss.student_id = ? ORDER BY sub.name, ss.id`).bind(p.student_id).all();
    return json({ subjects: rows.results });
  }
  if (path === "/internal/student-subjects/create") {
    if (!p?.id || !p?.student_id || !p?.subject_id || !p?.actor_id || !validSelection(p)) return json({ error: "invalid_input" }, 400);
    if (!await canAccess(env, p.student_id, p.actor_id, true)) return json({ error: "forbidden" }, 403);
    if (p.curriculum_variant_id != null && !await validVariant(env, p.subject_id, p.curriculum_variant_id)) {
      return json({ error: "curriculum_variant_mismatch" }, 422);
    }
    const result = await env.DB.prepare(`INSERT INTO student_subjects
      (id, student_id, subject_id, strength_level, target_level, is_weak_subject, is_goal_subject, priority_override, curriculum_variant_id)
      SELECT ?, s.id, sub.id, ?, ?, ?, ?, ?, ? FROM students s JOIN subjects sub ON sub.grade = s.grade
      WHERE s.id = ? AND sub.id = ? AND sub.is_active = 1
        AND sub.code NOT IN ('FOREIGN_LANGUAGE_2', 'ETHNIC_LANGUAGE')
        AND EXISTS (SELECT 1 FROM curriculum_topics ct WHERE ct.subject_id = sub.id
          AND ct.grade = s.grade AND ct.review_status = 'verified')`)
      .bind(p.id, p.strength_level ?? null, p.target_level ?? null, p.is_weak_subject ? 1 : 0,
        p.is_goal_subject ? 1 : 0, p.priority_override ?? null, p.curriculum_variant_id ?? null, p.student_id, p.subject_id).run();
    if (result.meta.changes) return json({ id: p.id }, 201);
    const subject = await env.DB.prepare(`SELECT sub.id, sub.code FROM students s JOIN subjects sub ON sub.grade = s.grade
      WHERE s.id = ? AND sub.id = ? AND sub.is_active = 1`).bind(p.student_id, p.subject_id).first();
    if (subject && outOfScopeSubjectCodes.has(subject.code)) return json({ error: "subject_out_of_scope" }, 422);
    return json({ error: subject ? "subject_has_no_topics" : "subject_grade_mismatch" }, 422);
  }
  if (path === "/internal/student-subjects/update") {
    if (!p?.id || !p?.student_id || !p?.actor_id || !validSelection(p)) return json({ error: "invalid_input" }, 400);
    if (!await canAccess(env, p.student_id, p.actor_id, true)) return json({ error: "forbidden" }, 403);
    const selection = await env.DB.prepare("SELECT subject_id FROM student_subjects WHERE id = ? AND student_id = ?")
      .bind(p.id, p.student_id).first();
    if (!selection) return json({ error: "not_found" }, 404);
    if (p.curriculum_variant_id != null && !await validVariant(env, selection.subject_id, p.curriculum_variant_id)) {
      return json({ error: "curriculum_variant_mismatch" }, 422);
    }
    const result = await env.DB.prepare(`UPDATE student_subjects SET strength_level = ?, target_level = ?,
      is_weak_subject = ?, is_goal_subject = ?, priority_override = ?, curriculum_variant_id = ?, updated_at = datetime('now')
      WHERE id = ? AND student_id = ?`)
      .bind(p.strength_level ?? null, p.target_level ?? null, p.is_weak_subject ? 1 : 0,
        p.is_goal_subject ? 1 : 0, p.priority_override ?? null, p.curriculum_variant_id ?? null, p.id, p.student_id).run();
    return result.meta.changes ? json({ id: p.id }) : json({ error: "not_found" }, 404);
  }
  if (path === "/internal/student-subjects/delete") {
    if (!p?.id || !p?.student_id || !p?.actor_id) return json({ error: "invalid_input" }, 400);
    if (!await canAccess(env, p.student_id, p.actor_id, true)) return json({ error: "forbidden" }, 403);
    const used = await env.DB.prepare(`SELECT 1 FROM goals g JOIN student_subjects ss ON ss.subject_id = g.subject_id
      WHERE ss.id = ? AND ss.student_id = ? AND g.student_id = ss.student_id LIMIT 1`)
      .bind(p.id, p.student_id).first();
    if (used) return json({ error: "subject_has_goals" }, 409);
    const result = await env.DB.prepare("DELETE FROM student_subjects WHERE id = ? AND student_id = ?")
      .bind(p.id, p.student_id).run();
    return result.meta.changes ? json({ id: p.id }) : json({ error: "not_found" }, 404);
  }
  return null;
}

async function validVariant(env, subjectId, variantId) {
  if (typeof variantId !== "string") return false;
  return !!await env.DB.prepare(`SELECT 1 FROM curriculum_variants v WHERE v.id = ? AND v.subject_id = ?
    AND EXISTS (SELECT 1 FROM curriculum_topics ct WHERE ct.curriculum_variant_id = v.id AND ct.review_status = 'verified')`)
    .bind(variantId, subjectId).first();
}
