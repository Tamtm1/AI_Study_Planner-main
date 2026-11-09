-- Additive upgrade: submitted answers and old evidence remain intact.
ALTER TABLE learning_attempts ADD COLUMN automatic_score REAL CHECK(automatic_score BETWEEN 0 AND 100);
ALTER TABLE learning_attempts ADD COLUMN review_status TEXT NOT NULL DEFAULT 'none'
  CHECK(review_status IN ('none','pending','completed','revision_requested'));
ALTER TABLE learning_attempts ADD COLUMN review_revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE learning_attempts ADD COLUMN evidence_recorded INTEGER NOT NULL DEFAULT 0 CHECK(evidence_recorded IN (0,1));
ALTER TABLE learning_attempts ADD COLUMN score_source TEXT NOT NULL DEFAULT 'deterministic-v1';
ALTER TABLE learning_attempts ADD COLUMN timing_client_id TEXT;
ALTER TABLE learning_attempts ADD COLUMN timing_last_seen_at TEXT;
ALTER TABLE learning_attempts ADD COLUMN timing_active INTEGER NOT NULL DEFAULT 0 CHECK(timing_active IN (0,1));
ALTER TABLE learning_attempts ADD COLUMN timing_event_id TEXT;
UPDATE learning_attempts SET automatic_score=score,
  review_status=CASE WHEN mastery_status='needs_review' THEN 'pending' ELSE 'none' END,
  evidence_recorded=CASE WHEN EXISTS(SELECT 1 FROM mastery_events e WHERE e.attempt_id=learning_attempts.id) THEN 1 ELSE 0 END;
-- Old partial scores are retained separately, never presented as whole-paper scores.
UPDATE learning_attempts SET score=NULL WHERE review_status='pending';

CREATE TABLE learning_attempt_reviews (
  id TEXT PRIMARY KEY,
  attempt_id TEXT NOT NULL REFERENCES learning_attempts(id) ON DELETE RESTRICT,
  version_id TEXT NOT NULL REFERENCES learning_unit_versions(id) ON DELETE RESTRICT,
  content_hash TEXT NOT NULL,
  reviewer_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  decision TEXT NOT NULL CHECK(decision IN ('completed','revision_requested')),
  revision INTEGER NOT NULL CHECK(revision>0),
  rubric_version TEXT NOT NULL DEFAULT 'parent-rubric-v1',
  criteria_json TEXT NOT NULL CHECK(json_valid(criteria_json)),
  note TEXT NOT NULL CHECK(length(note)<=2000),
  request_hash TEXT NOT NULL,
  command_token TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(attempt_id,revision)
);
CREATE INDEX idx_learning_reviews_attempt ON learning_attempt_reviews(attempt_id,created_at);
CREATE INDEX idx_learning_review_queue ON learning_attempts(student_id,review_status,submitted_at);
CREATE TRIGGER append_only_attempt_review BEFORE UPDATE ON learning_attempt_reviews
BEGIN SELECT RAISE(ABORT,'append_only_attempt_review'); END;
CREATE TRIGGER preserve_attempt_review BEFORE DELETE ON learning_attempt_reviews
BEGIN SELECT RAISE(ABORT,'append_only_attempt_review'); END;
ALTER TABLE student_unit_progress ADD COLUMN evidence_source TEXT NOT NULL DEFAULT 'deterministic-v1';
ALTER TABLE student_objective_progress ADD COLUMN evidence_source TEXT NOT NULL DEFAULT 'deterministic-v1';

-- Prevent self/missing/cross-grade/cross-branch edges and cycles even for concurrent imports.
CREATE TRIGGER learning_prerequisite_scope BEFORE INSERT ON learning_unit_versions
WHEN EXISTS (
  SELECT 1 FROM json_each(NEW.content_json,'$.prerequisites') edge
  WHERE edge.value=(SELECT code FROM learning_units WHERE id=NEW.unit_id) OR NOT EXISTS (
    SELECT 1 FROM learning_units parent JOIN curriculum_topics pt ON pt.id=parent.topic_id
    JOIN learning_units child ON child.id=NEW.unit_id JOIN curriculum_topics ct ON ct.id=child.topic_id
    WHERE parent.code=edge.value AND pt.grade=ct.grade AND pt.subject_id=ct.subject_id
      AND (pt.curriculum_variant_id IS NULL OR pt.curriculum_variant_id=ct.curriculum_variant_id)))
BEGIN SELECT RAISE(ABORT,'invalid_learning_prerequisite_scope'); END;
CREATE TRIGGER learning_prerequisite_cycle BEFORE INSERT ON learning_unit_versions
WHEN EXISTS (
  WITH RECURSIVE dependencies(code) AS (
    SELECT value FROM json_each(NEW.content_json,'$.prerequisites')
    UNION
    SELECT edge.value FROM dependencies d JOIN learning_units u ON u.code=d.code
    JOIN learning_unit_versions v ON v.unit_id=u.id AND v.version=(SELECT MAX(v2.version) FROM learning_unit_versions v2 WHERE v2.unit_id=u.id)
    JOIN json_each(v.content_json,'$.prerequisites') edge)
  SELECT 1 FROM dependencies WHERE code=(SELECT code FROM learning_units WHERE id=NEW.unit_id))
BEGIN SELECT RAISE(ABORT,'learning_prerequisite_cycle'); END;

CREATE TABLE learning_operations (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  attempt_id TEXT REFERENCES learning_attempts(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK(kind IN ('content_error','tutor_fallback')),
  category TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_learning_operations_student ON learning_operations(student_id,kind,created_at);
