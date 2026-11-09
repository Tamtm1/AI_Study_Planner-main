"""Content security, immutable review receipts and real local import behavior."""

import json
import sqlite3
import sys
from datetime import date

import pytest

from app.schemas.learning_content import LearningQuestion
from app.services.learning.content import (
    DEFAULT_PACK,
    REVIEW_CHECKLIST,
    ROOT,
    content_hash,
    load_pack,
    public_content,
    publishing_payload,
    validate_content,
    validate_review,
)
from app.services.learning.content_sql import export_sql

if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


@pytest.fixture
def units():
    return load_pack(ROOT / "document" / "learning-content" / "packs" / "local-preview.json")


def expected_preview_units():
    draft_pack = ROOT / "document" / "learning-content" / "packs" / "gemini-curriculum-drafts.json"
    return 64 + (len(load_pack(draft_pack)) if draft_pack.exists() else 0)


def review(unit):
    return {"unit_id": str(unit.id), "version": unit.version, "content_hash": content_hash(unit),
            "reviewer": "Qualified reviewer fixture", "reviewed_on": "2026-10-01", "decision": "approved",
            "checklist": dict.fromkeys(REVIEW_CHECKLIST, True), "notes": "Test fixture only; never a real content approval."}


def test_original_packs_cover_every_supported_grade_and_subject_without_auto_approval(units):
    assert len(units) == expected_preview_units()
    assert {unit.grade for unit in units} == {6, 7, 8, 9}
    assert len({unit.subject_code for unit in units}) == 11
    assert {unit.status for unit in units} == {"draft"}
    assert len(load_pack(DEFAULT_PACK)) == 16
    assert {unit.code for unit in units if unit.code.startswith("MATH6.")} >= {
        "MATH6.FRACTIONS", "MATH6.DECIMALS_RATIOS", "MATH6.PLANE_FIGURES",
        "MATH6.BASIC_GEOMETRY", "MATH6.MEASUREMENT_PRACTICE", "MATH6.DATA_PROBABILITY",
    }
    assert {unit.code for unit in units if unit.code.startswith("FOREIGN_LANGUAGE_16.")} >= {
        "FOREIGN_LANGUAGE_16.COMMUNITY", "FOREIGN_LANGUAGE_16.WORLD_PLACES",
        "FOREIGN_LANGUAGE_16.FUTURE_HOME", "FOREIGN_LANGUAGE_16.LANGUAGE_TOOLKIT",
        "FOREIGN_LANGUAGE_16.WRITING_TALK",
    }
    group_c = [unit for unit in units if unit.subject_code in {"ARTS", "PHYSICAL_EDUCATION", "EXPERIENTIAL_GUIDANCE"}]
    assert len(group_c) >= 12
    assert all(unit.completion_policy == "activity_evidence" for unit in group_c)
    assert all(all(question.type == "short_answer" for question in unit.questions) for unit in group_c)


def test_public_projection_never_contains_private_answers_or_variant_keys(units):
    for unit in units:
        for question in public_content(unit)["questions"]:
            assert not {"answer", "answer_key", "accepted_answers", "explanation", "hints", "template", "rubric"}.intersection(question)


@pytest.mark.parametrize("change", [
    lambda raw: raw["questions"][3].update(answer="missing-option"),
    lambda raw: raw["questions"][3].update(required=False),
    lambda raw: raw["questions"][3].update(objective_key="not_in_unit"),
    lambda raw: raw["blocks"][0].update(body="<script>alert(1)</script>"),
    lambda raw: raw["source_manifest"][0].update(url="javascript:alert(1)"),
    lambda raw: raw["questions"][2].update(id=raw["questions"][1]["id"]),
    lambda raw: raw["questions"][2].update(prompt=raw["questions"][1]["prompt"]),
])
def test_invalid_answers_scope_ids_markup_and_sources_fail_closed(units, change):
    raw = units[0].model_dump(mode="json")
    change(raw)
    with pytest.raises(ValueError):
        validate_content(raw)


def test_source_must_match_selected_canonical_topic(units):
    unit = units[0]
    topic = {"topic_id": str(unit.topic_id), "grade": unit.grade, "subject_code": unit.subject_code,
             "source_url": "https://example.org/different-program.pdf"}
    with pytest.raises(ValueError, match="canonical Topic source"):
        validate_content(unit.model_dump(mode="json"), topic)


def test_activity_evidence_rejects_scored_quiz_question(units):
    activity = next(unit for unit in units if unit.completion_policy == "activity_evidence")
    raw = activity.model_dump(mode="json")
    quiz = next(question for question in raw["questions"] if question["type"] == "short_answer")
    quiz["type"] = "single_choice"
    quiz["options"] = [{"id": "a", "text": "Có"}, {"id": "b", "text": "Không"}]
    quiz["answer"] = "a"
    with pytest.raises(ValueError, match="Activity evidence"):
        validate_content(raw)


def test_review_is_bound_to_the_exact_lesson_and_answer_keys(units):
    unit = units[0]
    record = review(unit)
    validate_review(unit, record)
    changed = unit.model_copy(deep=True)
    changed.questions[4].answer = 99
    with pytest.raises(ValueError, match="stale"):
        validate_review(changed, record)
    changed = unit.model_copy(deep=True)
    changed.blocks[0].body += " Nội dung thay đổi."
    assert content_hash(changed) != content_hash(unit)


def test_project_owner_approval_receipts_match_every_released_unit(units):
    path = ROOT / "document" / "learning-content" / "review-queue.json"
    raw = json.loads(path.read_text(encoding="utf-8"))
    records = {record["unit_id"]: record for record in raw["reviews"]}
    assert raw["approval_basis"] == "Explicit project-owner instruction in chat on 2026-10-08"
    assert raw["additional_approval_basis"] == (
        "Explicit project-owner instruction in chat on 2026-10-10: approve all remaining learning content."
    )
    assert len(records) == len(units) == expected_preview_units()
    matched = 0
    for unit in units:
        record = records.get(str(unit.id))
        assert record is not None
        receipt = validate_review(unit, record)
        assert receipt.decision == "approved"
        assert receipt.reviewer == "Project owner (explicit approval)"
        assert receipt.content_hash == content_hash(unit)
        assert "does not claim" in receipt.notes
        matched += 1
    assert matched == len(units)


def test_default_release_selection_includes_owner_approved_units_and_rejects_stale_receipts(units):
    from scripts.learning_content import read_reviews, select_approved_units

    reviews = read_reviews(ROOT / "document" / "learning-content" / "review-queue.json")
    selected = select_approved_units(units, reviews)
    assert {unit.id for unit in selected} == {unit.id for unit in units}
    stale = dict(reviews)
    stale[str(units[0].id)] = {**stale[str(units[0].id)], "content_hash": "0" * 64}
    with pytest.raises(ValueError, match="stale"):
        select_approved_units(units, stale)


def test_approval_requires_complete_checklist_and_past_date(units):
    record = review(units[0])
    record["checklist"]["answer_keys"] = False
    with pytest.raises(ValueError, match="every content review"):
        validate_review(units[0], record)
    record = review(units[0])
    with pytest.raises(ValueError, match="future"):
        validate_review(units[0], record, today=date(2026, 9, 1))


def test_publishing_requires_approval_but_explicit_preview_remains_draft(units):
    with pytest.raises(ValueError, match="human approval"):
        publishing_payload(units[0])
    payload = publishing_payload(units[0], preview=True)
    assert payload["version"]["status"] == "draft"
    assert payload["content_preview"] is True
    assert "review" not in payload["version"]


def test_parameter_variants_are_data_only_and_validate_private_answers(units):
    numeric = next(q for unit in units for q in unit.questions if q.template and q.type == "numeric")
    assert len(numeric.template["variants"]) == 3
    raw = numeric.model_dump(mode="json")
    raw["template"]["code"] = "eval(user_input)"
    with pytest.raises(ValueError, match="generated code"):
        LearningQuestion.model_validate(raw)
    raw = numeric.model_dump(mode="json")
    raw["template"]["variants"][0]["answer_key"]["answer"] = True
    with pytest.raises(ValueError, match="finite"):
        LearningQuestion.model_validate(raw)


def test_every_variant_contributes_to_review_hash(units):
    unit = next(unit for unit in units if any(q.template for q in unit.questions))
    changed = unit.model_copy(deep=True)
    question = next(q for q in changed.questions if q.template)
    question.template["variants"][0]["answer_key"]["answer"] = 17
    assert content_hash(changed) != content_hash(unit)


def database():
    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys=ON")
    for migration in sorted((ROOT / "backend" / "migrations").glob("*.sql")):
        db.executescript(migration.read_text())
    return db


def test_sql_export_imports_actual_pack_idempotently_and_keeps_activity_policy(units):
    db = database()
    try:
        sql = export_sql(units, preview=True)
        assert "Draft preview only" in sql.splitlines()[0]
        db.executescript(sql)
        db.executescript(sql)
        assert db.execute("SELECT count(*) FROM learning_units").fetchone()[0] == len(units)
        assert db.execute("SELECT count(*) FROM question_items").fetchone()[0] == sum(len(unit.questions) for unit in units)
        assert db.execute("SELECT count(*) FROM question_templates").fetchone()[0] == sum(
            question.template is not None for unit in units for question in unit.questions
        )
        assert db.execute("SELECT count(*) FROM content_reviews").fetchone()[0] == 0
        assert db.execute("SELECT count(*) FROM learning_unit_versions WHERE status='published'").fetchone()[0] == 0
        assert db.execute("SELECT count(*) FROM learning_unit_versions WHERE json_extract(content_json,'$.completion_policy')='activity_evidence'").fetchone()[0] == sum(
            unit.completion_policy == "activity_evidence" for unit in units
        )
        edited = units[0].model_copy(deep=True)
        edited.blocks[0].body += " Chỉnh nội dung nhưng chưa tăng version."
        with pytest.raises(sqlite3.IntegrityError):
            db.executescript(export_sql([edited], preview=True))
    finally:
        db.close()


def test_reviewed_release_becomes_immutable_without_touching_real_approval(units):
    db = database()
    try:
        unit = units[0]
        sql = export_sql([unit], reviews={str(unit.id): review(unit)})
        assert "Receipt-approved local release" in sql.splitlines()[0]
        db.executescript(sql)
        db.executescript(sql)
        assert db.execute("SELECT status FROM learning_unit_versions").fetchone()[0] == "published"
        with pytest.raises(sqlite3.IntegrityError, match="immutable"):
            db.execute("UPDATE question_answer_keys SET answer_json='{}'")
    finally:
        db.close()


@pytest.mark.asyncio
async def test_authoring_kill_switch_and_missing_canonical_knowledge_fail_before_provider(monkeypatch, units):
    from app.services.learning import content_authoring

    monkeypatch.setattr(content_authoring.settings, "LEARNING_AUTHORING_ENABLED", False, raising=False)
    with pytest.raises(RuntimeError, match="disabled"):
        await content_authoring.author_draft({}, {}, code="MATH6.TEST")
    monkeypatch.setattr(content_authoring.settings, "LEARNING_AUTHORING_ENABLED", True, raising=False)
    with pytest.raises(ValueError, match="canonical core_knowledge"):
        await content_authoring.author_draft({}, {}, code="MATH6.TEST")


@pytest.mark.asyncio
async def test_authoring_forces_draft_and_fixes_canonical_metadata_without_student_records(monkeypatch, units):
    from app.services.learning import content_authoring

    monkeypatch.setattr(content_authoring.settings, "LEARNING_AUTHORING_ENABLED", True)
    supplied = units[0].model_dump(mode="json")
    supplied["status"] = "published"
    for question in supplied["questions"]:
        question["answer_json"] = json.dumps(question.pop("answer"), ensure_ascii=False)
    captured = {}

    async def fake_generate(prompt, schema, **kwargs):
        captured.update(prompt=prompt, schema=schema, kwargs=kwargs)
        return supplied.copy()

    monkeypatch.setattr(content_authoring.gemini_client, "generate_json", fake_generate)
    unit = units[0]
    topic = {"topic_id": str(unit.topic_id), "grade": unit.grade, "subject_code": unit.subject_code,
             "topic_title": "Tập hợp", "learning_objective": "Đếm tập hợp", "source_url": unit.source_manifest[0].url}
    canonical = {"core_knowledge": ["N gồm 0 và các số nguyên dương."], "objectives": [objective.model_dump() for objective in unit.objectives]}
    draft = await content_authoring.author_draft(topic, canonical, code="MATH6.TEST")
    assert draft.status == "draft" and draft.origin.startswith("gemini_draft:")
    assert "answer_json" in captured["schema"]["properties"]["questions"]["items"]["properties"]
    assert draft.objectives == unit.objectives
    assert {str(question.id) for question in draft.questions} != {str(question.id) for question in unit.questions}
    with pytest.raises(ValueError, match="student identities"):
        await content_authoring.author_draft(topic, {**canonical, "student_name": "Private record"}, code="MATH6.TEST")
