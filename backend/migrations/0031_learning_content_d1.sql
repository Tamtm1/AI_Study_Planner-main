-- Versioned learning content. Published payloads and answer keys are immutable.
CREATE TABLE learning_units (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL REFERENCES curriculum_topics(id) ON DELETE RESTRICT,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL CHECK(estimated_minutes BETWEEN 5 AND 90),
  difficulty INTEGER NOT NULL DEFAULT 2 CHECK(difficulty BETWEEN 1 AND 5),
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_learning_units_topic ON learning_units(topic_id,is_active,order_index);
CREATE TABLE learning_unit_versions (
  id TEXT PRIMARY KEY,
  unit_id TEXT NOT NULL REFERENCES learning_units(id) ON DELETE RESTRICT,
  version INTEGER NOT NULL CHECK(version > 0),
  schema_version TEXT NOT NULL DEFAULT 'learning-v1',
  content_json TEXT NOT NULL CHECK(json_valid(content_json)),
  source_manifest_json TEXT NOT NULL CHECK(json_valid(source_manifest_json)),
  origin TEXT NOT NULL CHECK(origin IN ('human','gemini_draft','mixed')),
  model TEXT,
  prompt_version TEXT,
  content_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','in_review','published','retired')),
  reviewed_by TEXT,
  reviewed_at TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(unit_id,version)
);
CREATE INDEX idx_learning_versions_status ON learning_unit_versions(unit_id,status,version DESC);
CREATE TABLE question_items (
  id TEXT PRIMARY KEY,
  version_id TEXT NOT NULL REFERENCES learning_unit_versions(id) ON DELETE RESTRICT,
  objective_key TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('single_choice','multi_choice','short_fill','numeric','ordering','matching','short_answer')),
  stage TEXT NOT NULL CHECK(stage IN ('warmup','practice','exit')),
  presentation_json TEXT NOT NULL CHECK(json_valid(presentation_json)),
  weight REAL NOT NULL DEFAULT 1 CHECK(weight > 0 AND weight <= 10),
  required INTEGER NOT NULL DEFAULT 1 CHECK(required IN (0,1)),
  order_index INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_learning_questions_version ON question_items(version_id,order_index,id);
CREATE TABLE question_answer_keys (
  question_id TEXT PRIMARY KEY REFERENCES question_items(id) ON DELETE RESTRICT,
  answer_json TEXT NOT NULL CHECK(json_valid(answer_json)),
  scorer_version TEXT NOT NULL DEFAULT 'deterministic-v1'
);
CREATE TABLE question_templates (
  question_id TEXT PRIMARY KEY REFERENCES question_items(id) ON DELETE RESTRICT,
  template_json TEXT NOT NULL CHECK(json_valid(template_json)),
  generator_version TEXT NOT NULL DEFAULT 'approved-v1'
);
CREATE TABLE content_reviews (
  id TEXT PRIMARY KEY,
  version_id TEXT NOT NULL REFERENCES learning_unit_versions(id) ON DELETE RESTRICT,
  content_hash TEXT NOT NULL,
  reviewer TEXT NOT NULL,
  decision TEXT NOT NULL CHECK(decision IN ('approved','changes_requested','rejected')),
  checklist_json TEXT NOT NULL CHECK(json_valid(checklist_json)),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE learning_media (
  id TEXT PRIMARY KEY,
  version_id TEXT NOT NULL REFERENCES learning_unit_versions(id) ON DELETE RESTRICT,
  type TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  checksum TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK(size_bytes >= 0),
  source TEXT NOT NULL,
  license TEXT NOT NULL
);
CREATE TRIGGER immutable_published_learning_version BEFORE UPDATE ON learning_unit_versions
WHEN OLD.status IN ('published','retired') AND (
  NEW.content_json IS NOT OLD.content_json OR NEW.content_hash IS NOT OLD.content_hash OR
  NEW.source_manifest_json IS NOT OLD.source_manifest_json OR NEW.unit_id IS NOT OLD.unit_id OR
  NEW.version IS NOT OLD.version OR NEW.schema_version IS NOT OLD.schema_version OR
  NEW.origin IS NOT OLD.origin OR NEW.model IS NOT OLD.model OR NEW.prompt_version IS NOT OLD.prompt_version OR
  NEW.status NOT IN ('published','retired'))
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER protect_published_learning_version BEFORE DELETE ON learning_unit_versions
WHEN OLD.status IN ('published','retired')
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER publish_requires_review BEFORE UPDATE OF status ON learning_unit_versions
WHEN NEW.status = 'published' AND OLD.status != 'published' AND NOT EXISTS
  (SELECT 1 FROM content_reviews r WHERE r.version_id = NEW.id AND r.content_hash = NEW.content_hash AND r.decision = 'approved')
BEGIN SELECT RAISE(ABORT,'content_review_required'); END;
CREATE TRIGGER insert_published_requires_review BEFORE INSERT ON learning_unit_versions
WHEN NEW.status = 'published'
BEGIN SELECT RAISE(ABORT,'content_review_required'); END;
CREATE TRIGGER immutable_published_question_insert BEFORE INSERT ON question_items
WHEN EXISTS(SELECT 1 FROM learning_unit_versions v WHERE v.id=NEW.version_id AND v.status IN ('published','retired'))
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_published_question_update BEFORE UPDATE ON question_items
WHEN EXISTS(SELECT 1 FROM learning_unit_versions v WHERE v.id=OLD.version_id AND v.status IN ('published','retired'))
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_published_question_delete BEFORE DELETE ON question_items
WHEN EXISTS(SELECT 1 FROM learning_unit_versions v WHERE v.id=OLD.version_id AND v.status IN ('published','retired'))
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_published_answer_insert BEFORE INSERT ON question_answer_keys
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_unit_versions v ON v.id=q.version_id WHERE q.id=NEW.question_id AND v.status IN ('published','retired'))
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_published_answer_update BEFORE UPDATE ON question_answer_keys
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_unit_versions v ON v.id=q.version_id WHERE q.id=OLD.question_id AND v.status IN ('published','retired'))
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_published_answer_delete BEFORE DELETE ON question_answer_keys
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_unit_versions v ON v.id=q.version_id WHERE q.id=OLD.question_id AND v.status IN ('published','retired'))
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_published_template_insert BEFORE INSERT ON question_templates
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_unit_versions v ON v.id=q.version_id WHERE q.id=NEW.question_id AND v.status IN ('published','retired'))
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_published_template_update BEFORE UPDATE ON question_templates
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_unit_versions v ON v.id=q.version_id WHERE q.id=OLD.question_id AND v.status IN ('published','retired'))
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
CREATE TRIGGER immutable_published_template_delete BEFORE DELETE ON question_templates
WHEN EXISTS(SELECT 1 FROM question_items q JOIN learning_unit_versions v ON v.id=q.version_id WHERE q.id=OLD.question_id AND v.status IN ('published','retired'))
BEGIN SELECT RAISE(ABORT,'immutable_learning_content'); END;
