"""Generate validated import SQL for local D1; runtime publishing uses Worker."""

import json
from typing import Any
from uuid import NAMESPACE_URL, uuid5

from app.schemas.learning_content import LearningUnitContent
from app.services.learning.content import publishing_payload


def _literal(value: Any) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return str(int(value))
    if isinstance(value, (float, int)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def _json(value: Any) -> str:
    return _literal(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False))


def export_sql(units: list[LearningUnitContent], *, preview: bool = False, reviews: dict[str, dict] | None = None) -> str:
    """Export is repeatable; a changed body needs a new version, never overwrite."""
    payloads = [publishing_payload(unit, preview=preview, review=(reviews or {}).get(str(unit.id))) for unit in units]
    approval_note = (
        "Draft preview only; it does not assert an approval receipt."
        if preview
        else "Receipt-approved local release; this does not assert independent subject-matter review."
    )
    statements = [f"-- Validated learning import. {approval_note}",
                  "-- Private answer keys are included: never serve this SQL as a frontend asset."]
    # All identities precede version inserts so dependency guards work on a fresh DB.
    for payload in payloads:
        metadata = [payload["unit"][key] for key in ("id", "topic_id", "code", "title", "estimated_minutes", "difficulty", "order_index")]
        statements.append("INSERT OR IGNORE INTO learning_units (id,topic_id,code,title,estimated_minutes,difficulty,order_index) VALUES (" + ",".join(map(_literal, metadata)) + ");")
    for payload in payloads:
        unit, version = payload["unit"], payload["version"]
        uid, vid = _literal(unit["id"]), _literal(version["id"])
        metadata = [unit[key] for key in ("id", "topic_id", "code", "title", "estimated_minutes", "difficulty", "order_index")]
        statements.append("INSERT OR IGNORE INTO learning_units (id,topic_id,code,title,estimated_minutes,difficulty,order_index) VALUES (" + ",".join(map(_literal, metadata)) + ");")
        # On a conflicting version, a deliberate invalid JSON value fails the table CHECK.
        # This avoids silently importing edited content under an existing pinned version ID.
        content = {key: version[key] for key in ("objectives", "prerequisites", "blocks", "completion_policy")}
        statements.append(
            "INSERT INTO learning_unit_versions (id,unit_id,version,schema_version,content_json,source_manifest_json,origin,prompt_version,content_hash,status) VALUES ("
            + ",".join([vid, uid, _literal(version["version"]), _literal("learning-v1"), _json(content), _json(version["source_manifest"]),
                        _literal(version["origin"]), _literal(version.get("prompt_version")), _literal(version["content_hash"]), "'draft'"])
            + ") ON CONFLICT(id) DO UPDATE SET content_json=CASE WHEN learning_unit_versions.content_hash=excluded.content_hash THEN learning_unit_versions.content_json ELSE 'invalid-json-version-conflict' END;"
        )
        for index, question in enumerate(payload["questions"]):
            presentation = {key: question[key] for key in ("prompt", "options")}
            # Preserve same-version questions on retries; changed content was rejected above.
            values = [question["id"], version["id"], question["objective_key"], question["type"], question["stage"]]
            statements.append("INSERT INTO question_items (id,version_id,objective_key,type,stage,presentation_json,weight,required,order_index) SELECT "
                              + ",".join(map(_literal, values)) + "," + _json(presentation) + ","
                              + ",".join(map(_literal, [question["weight"], question["required"], index]))
                              + f" WHERE NOT EXISTS (SELECT 1 FROM question_items WHERE id={_literal(question['id'])});")
            statements.append("INSERT INTO question_answer_keys (question_id,answer_json,scorer_version) SELECT "
                              + _literal(question["id"]) + "," + _json(question["answer_key"]) + ",'deterministic-v1'"
                              + f" WHERE NOT EXISTS (SELECT 1 FROM question_answer_keys WHERE question_id={_literal(question['id'])});")
            if question.get("template"):
                statements.append("INSERT INTO question_templates (question_id,template_json,generator_version) SELECT "
                                  + _literal(question["id"]) + "," + _json(question["template"]) + ",'approved-v1'"
                                  + f" WHERE NOT EXISTS (SELECT 1 FROM question_templates WHERE question_id={_literal(question['id'])});")
        review = version.get("review")
        if not preview and review:
            rid = str(uuid5(NAMESPACE_URL, f"studyplanner:review:{version['id']}:{review['content_hash']}:{review['reviewer']}"))
            statements.append("INSERT OR IGNORE INTO content_reviews (id,version_id,content_hash,reviewer,decision,checklist_json,note,created_at) VALUES ("
                              + ",".join(map(_literal, [rid, version["id"], review["content_hash"], review["reviewer"], "approved"]))
                              + "," + _json(review["checklist"]) + "," + _literal(review["notes"]) + "," + _literal(review["reviewed_on"] + " 00:00:00") + ");")
            statements.append(f"UPDATE learning_unit_versions SET status='published',reviewed_by={_literal(review['reviewer'])},reviewed_at={_literal(review['reviewed_on'])},published_at=datetime('now') WHERE id={vid} AND status IN ('draft','in_review');")
    return "\n".join(statements) + "\n"
