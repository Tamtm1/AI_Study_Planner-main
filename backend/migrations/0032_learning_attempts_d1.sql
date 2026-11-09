ALTER TABLE study_tasks ADD COLUMN learning_unit_id TEXT REFERENCES learning_units(id) ON DELETE RESTRICT;
ALTER TABLE study_tasks ADD COLUMN learning_unit_version_id TEXT REFERENCES learning_unit_versions(id) ON DELETE RESTRICT;
ALTER TABLE study_tasks ADD COLUMN completion_policy TEXT NOT NULL DEFAULT 'legacy_self_report'
  CHECK(completion_policy IN ('legacy_self_report','assessment_required','activity_evidence'));
ALTER TABLE study_tasks ADD COLUMN content_snapshot_hash TEXT;
CREATE TABLE learning_attempts (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES study_tasks(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  version_id TEXT NOT NULL REFERENCES learning_unit_versions(id) ON DELETE RESTRICT,
  state TEXT NOT NULL DEFAULT 'in_progress' CHECK(state IN ('in_progress','submitted','graded','abandoned')),
  attempt_number INTEGER NOT NULL DEFAULT 1 CHECK(attempt_number > 0),
  step TEXT NOT NULL DEFAULT 'objectives',
  revision INTEGER NOT NULL DEFAULT 0,
  mutation_token TEXT,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  submitted_at TEXT,
  graded_at TEXT,
  assessment_started_at TEXT,
  active_seconds INTEGER NOT NULL DEFAULT 0 CHECK(active_seconds BETWEEN 0 AND 86400),
  score REAL CHECK(score BETWEEN 0 AND 100),
  confidence INTEGER CHECK(confidence BETWEEN 1 AND 5),
  difficulty INTEGER CHECK(difficulty BETWEEN 1 AND 5),
  idempotency_key TEXT NOT NULL UNIQUE,
  scorer_version TEXT NOT NULL DEFAULT 'deterministic-v1',
  objective_scores_json TEXT CHECK(objective_scores_json IS NULL OR json_valid(objective_scores_json)),
  next_review_at TEXT,
  mastery_status TEXT NOT NULL DEFAULT 'not_assessed' CHECK(mastery_status IN ('not_assessed','provisional','confirmed','needs_review')),
  UNIQUE(task_id,attempt_number)
);
CREATE UNIQUE INDEX idx_learning_one_active ON learning_attempts(task_id) WHERE state IN ('in_progress','submitted');
CREATE INDEX idx_learning_attempt_student ON learning_attempts(student_id,started_at DESC);
CREATE TABLE attempt_item_instances (
  attempt_id TEXT NOT NULL REFERENCES learning_attempts(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES question_items(id) ON DELETE RESTRICT,
  public_json TEXT NOT NULL CHECK(json_valid(public_json)),
  grading_json TEXT NOT NULL CHECK(json_valid(grading_json)),
  order_index INTEGER NOT NULL,
  PRIMARY KEY(attempt_id,question_id)
);
CREATE TABLE learning_responses (
  attempt_id TEXT NOT NULL REFERENCES learning_attempts(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES question_items(id) ON DELETE RESTRICT,
  response_json TEXT CHECK(response_json IS NULL OR json_valid(response_json)),
  sequence INTEGER NOT NULL DEFAULT 0,
  correct INTEGER CHECK(correct IN (0,1)),
  score REAL CHECK(score BETWEEN 0 AND 100),
  hint_count INTEGER NOT NULL DEFAULT 0 CHECK(hint_count BETWEEN 0 AND 3),
  feedback_code TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(attempt_id,question_id),
  FOREIGN KEY(attempt_id,question_id) REFERENCES attempt_item_instances(attempt_id,question_id)
);
CREATE TABLE attempt_checkpoints (
  attempt_id TEXT PRIMARY KEY REFERENCES learning_attempts(id) ON DELETE CASCADE,
  step TEXT NOT NULL DEFAULT 'objectives',
  completed_blocks_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(completed_blocks_json)),
  draft_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(draft_json)),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE learning_activity_events (
  id TEXT PRIMARY KEY,
  attempt_id TEXT NOT NULL REFERENCES learning_attempts(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  payload_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(payload_json)),
  command_token TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_learning_events_attempt ON learning_activity_events(attempt_id,created_at);
-- Preview content used by an attempt is also pinned. Editing requires a new version.
CREATE TRIGGER immutable_attempt_learning_version BEFORE UPDATE ON learning_unit_versions
WHEN EXISTS(SELECT 1 FROM learning_attempts a WHERE a.version_id=OLD.id) AND
 (NEW.content_json IS NOT OLD.content_json OR NEW.content_hash IS NOT OLD.content_hash OR NEW.source_manifest_json IS NOT OLD.source_manifest_json)
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_attempt_question BEFORE UPDATE ON question_items
WHEN EXISTS(SELECT 1 FROM learning_attempts a WHERE a.version_id=OLD.version_id)
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_attempt_question_insert BEFORE INSERT ON question_items
WHEN EXISTS(SELECT 1 FROM learning_attempts a WHERE a.version_id=NEW.version_id)
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_attempt_question_delete BEFORE DELETE ON question_items
WHEN EXISTS(SELECT 1 FROM learning_attempts a WHERE a.version_id=OLD.version_id)
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_attempt_answer_insert BEFORE INSERT ON question_answer_keys
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_attempts a ON a.version_id=q.version_id WHERE q.id=NEW.question_id)
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_attempt_answer_update BEFORE UPDATE ON question_answer_keys
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_attempts a ON a.version_id=q.version_id WHERE q.id=OLD.question_id)
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_attempt_answer_delete BEFORE DELETE ON question_answer_keys
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_attempts a ON a.version_id=q.version_id WHERE q.id=OLD.question_id)
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_attempt_template_insert BEFORE INSERT ON question_templates
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_attempts a ON a.version_id=q.version_id WHERE q.id=NEW.question_id)
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_attempt_template_update BEFORE UPDATE ON question_templates
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_attempts a ON a.version_id=q.version_id WHERE q.id=OLD.question_id)
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_attempt_template_delete BEFORE DELETE ON question_templates
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_attempts a ON a.version_id=q.version_id WHERE q.id=OLD.question_id)
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
