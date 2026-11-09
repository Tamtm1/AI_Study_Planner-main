"""The v2 release is immutable, graph-valid and preserves existing attempted content."""
import json
import sqlite3
from copy import deepcopy
from uuid import uuid4

import pytest

from app.services.learning.content import (
    ROOT,
    content_hash,
    load_pack,
    validate_dependencies,
    validate_review,
)
from app.services.learning.content_sql import export_sql


@pytest.fixture(scope="module")
def releases():
    path = ROOT / "document/learning-content"
    return load_pack(path / "packs/local-preview.json"), load_pack(path / "packs/local-v2.json"), {
        row["unit_id"]: row for row in json.loads((path / "reviews-v2.json").read_text())["reviews"]}


def test_release_has_real_dependencies_and_exit_banks_with_hash_bound_receipts(releases):
    old, new, receipts = releases
    assert len(old) == len(new) == 456
    assert sum(bool(unit.prerequisites) for unit in new) == 32
    assert sum(unit.version == 2 for unit in new) == 304
    for base, unit in zip(old, new):
        validate_review(unit, receipts[str(unit.id)])
        assert unit.id == base.id and unit.topic_id == base.topic_id
        if unit.completion_policy == "assessment_required":
            assert content_hash(unit) != content_hash(base)
            assert any(q.stage == "exit" and q.template for q in unit.questions)
            assert not {q.id for q in unit.questions} & {q.id for q in base.questions}
            for q in unit.questions:
                if q.template:
                    variants = q.template["variants"]
                    assert len({v["presentation"]["prompt"] for v in variants}) == len(variants)
        else:
            assert content_hash(unit) == content_hash(base)


def test_dependency_validation_rejects_unknown_self_cycle_scope_and_activity(releases):
    _, units, _ = releases
    roots = [unit for unit in units if unit.grade == 6 and unit.subject_code == "MATH"][:2]
    for edges, error in [([["MISSING"], []], "existing"), ([[roots[0].code], []], "another"),
                         ([[roots[1].code], [roots[0].code]], "cycle")]:
        sample = deepcopy(roots)
        for unit, deps in zip(sample, edges):
            unit.prerequisites = deps
        with pytest.raises(ValueError, match=error):
            validate_dependencies(sample)
    sample = deepcopy(roots)
    sample[0].prerequisites = [sample[1].code]
    sample[1].grade = 7
    with pytest.raises(ValueError, match="scope"):
        validate_dependencies(sample)


def test_v1_upgrade_keeps_old_attempt_keys_and_can_import_v2_twice(releases):
    old, new, receipts = releases
    db = sqlite3.connect(":memory:")
    try:
        db.execute("PRAGMA foreign_keys=ON")
        for migration in sorted((ROOT / "backend/migrations").glob("*.sql")):
            db.executescript(migration.read_text())
        db.executescript(export_sql(old, preview=True))
        before = db.execute("SELECT id,content_hash,content_json FROM learning_unit_versions ORDER BY id").fetchall()
        keys = db.execute("SELECT question_id,answer_json FROM question_answer_keys ORDER BY question_id").fetchall()
        db.executescript(export_sql(new, reviews=receipts))
        db.executescript(export_sql(new, reviews=receipts))
        assert db.execute("SELECT id,content_hash,content_json FROM learning_unit_versions WHERE version=1 ORDER BY id").fetchall() == before
        assert all(db.execute("SELECT answer_json FROM question_answer_keys WHERE question_id=?", (qid,)).fetchone()[0] == key for qid, key in keys)
        assert db.execute("SELECT COUNT(*) FROM learning_unit_versions").fetchone()[0] == 760
        assert db.execute("SELECT COUNT(*) FROM learning_units").fetchone()[0] == 456
        assert not db.execute("PRAGMA foreign_key_check").fetchall()
    finally:
        db.close()


def test_migration_0036_preserves_a_submitted_paper_and_original_completion_minutes(releases):
    old, _, _ = releases
    db = sqlite3.connect(":memory:")
    try:
        db.execute("PRAGMA foreign_keys=ON")
        for migration in sorted((ROOT / "backend/migrations").glob("*.sql")):
            if migration.name.startswith("0036"):
                break
            db.executescript(migration.read_text())
        unit = next(u for u in old if u.grade == 6 and any(q.stage == "exit" and q.type == "short_answer" for q in u.questions) and u.completion_policy == "assessment_required")
        db.executescript(export_sql([unit], preview=True))
        version = db.execute("SELECT id FROM learning_unit_versions").fetchone()[0]
        user, student, plan, task, attempt = [str(uuid4()) for _ in range(5)]
        db.execute("INSERT INTO users(id,email,hashed_password,full_name,role) VALUES(?,?,'test','Synthetic upgrade','student')", (user, f"{user}@example.invalid"))
        db.execute("INSERT INTO students(id,user_id,grade,display_name) VALUES(?,?,6,'Synthetic upgrade')", (student, user))
        db.execute("INSERT INTO study_plans(id,student_id,title,status,start_date,end_date) VALUES(?,?,'Upgrade','active','2026-10-05','2026-10-11')", (plan, student))
        subject = db.execute("SELECT subject_id FROM curriculum_topics WHERE id=?", (str(unit.topic_id),)).fetchone()[0]
        db.execute("INSERT INTO student_subjects(id,student_id,subject_id) VALUES(?,?,?)", (str(uuid4()), student, subject))
        db.execute("INSERT INTO study_tasks(id,study_plan_id,title,subject_id,curriculum_topic_id,estimated_minutes,status,scheduled_start,scheduled_end,completed_at,actual_minutes,learning_unit_id,learning_unit_version_id,content_snapshot_hash,completion_policy) VALUES(?,?,'Upgrade',?,?,30,'completed','2026-10-10T11:30:00Z','2026-10-10T12:00:00Z','2026-10-10T12:00:00Z',30,?,?,?,'assessment_required')",
                   (task, plan, subject, str(unit.topic_id), str(unit.id), version, content_hash(unit)))
        db.execute("INSERT INTO learning_attempts(id,task_id,student_id,version_id,state,idempotency_key,score,active_seconds,mastery_status) VALUES(?,?,?,?,'graded',?,100,1800,'needs_review')", (attempt, task, student, version, str(uuid4())))
        q = next(q for q in unit.questions if q.type == "short_answer" and q.stage == "exit")
        public = json.dumps({"id": str(q.id), "prompt": q.prompt, "type": q.type, "stage": q.stage})
        private = json.dumps(q.answer)
        db.execute("INSERT INTO attempt_item_instances(attempt_id,question_id,public_json,grading_json,order_index) VALUES(?,?,?,?,0)", (attempt, str(q.id), public, private))
        db.execute("INSERT INTO learning_responses(attempt_id,question_id,response_json) VALUES(?,?,?)", (attempt, str(q.id), json.dumps("Original submitted answer")))
        db.commit()
        db.executescript((ROOT / "backend/migrations/0036_learning_review_and_timing_d1.sql").read_text())
        assert db.execute("SELECT score,automatic_score,review_status,active_seconds,evidence_recorded FROM learning_attempts WHERE id=?", (attempt,)).fetchone() == (None, 100, "pending", 1800, 0)
        assert db.execute("SELECT public_json,grading_json FROM attempt_item_instances WHERE attempt_id=?", (attempt,)).fetchone() == (public, private)
        assert json.loads(db.execute("SELECT response_json FROM learning_responses WHERE attempt_id=?", (attempt,)).fetchone()[0]) == "Original submitted answer"
        assert db.execute("SELECT actual_minutes FROM study_tasks WHERE id=?", (task,)).fetchone()[0] == 30
        assert not db.execute("PRAGMA foreign_key_check").fetchall()
    finally:
        db.close()
