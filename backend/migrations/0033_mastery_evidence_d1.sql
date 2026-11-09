CREATE TABLE mastery_events (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL REFERENCES curriculum_topics(id) ON DELETE RESTRICT,
  unit_id TEXT NOT NULL REFERENCES learning_units(id) ON DELETE RESTRICT,
  attempt_id TEXT NOT NULL REFERENCES learning_attempts(id) ON DELETE RESTRICT,
  objective_key TEXT NOT NULL,
  evidence_type TEXT NOT NULL CHECK(evidence_type IN ('assessment','delayed_review','activity')),
  score REAL NOT NULL CHECK(score BETWEEN 0 AND 100),
  weight REAL NOT NULL CHECK(weight BETWEEN 0 AND 1),
  occurred_at TEXT NOT NULL,
  algorithm_version TEXT NOT NULL DEFAULT 'evidence-v2',
  source TEXT NOT NULL DEFAULT 'deterministic-v1',
  UNIQUE(attempt_id,objective_key)
);
CREATE INDEX idx_mastery_evidence_student ON mastery_events(student_id,unit_id,occurred_at);
CREATE TRIGGER append_only_mastery_events BEFORE UPDATE ON mastery_events
BEGIN SELECT RAISE(ABORT,'append_only_mastery_evidence'); END;
CREATE TABLE student_unit_progress (
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL REFERENCES learning_units(id) ON DELETE RESTRICT,
  mastery REAL CHECK(mastery BETWEEN 0 AND 100),
  mastery_status TEXT NOT NULL DEFAULT 'provisional' CHECK(mastery_status IN ('provisional','confirmed','needs_review')),
  best_score REAL CHECK(best_score BETWEEN 0 AND 100),
  latest_score REAL CHECK(latest_score BETWEEN 0 AND 100),
  attempts_count INTEGER NOT NULL DEFAULT 0,
  last_studied_at TEXT,
  next_review_at TEXT,
  algorithm_version TEXT NOT NULL DEFAULT 'evidence-v2',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(student_id,unit_id)
);
ALTER TABLE student_topic_progress ADD COLUMN mastery_status TEXT NOT NULL DEFAULT 'legacy_self_report';
ALTER TABLE student_topic_progress ADD COLUMN evidence_count INTEGER NOT NULL DEFAULT 0;
CREATE TABLE student_misconceptions (
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL REFERENCES learning_units(id) ON DELETE RESTRICT,
  code TEXT NOT NULL,
  occurrences INTEGER NOT NULL DEFAULT 1,
  last_seen_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','resolved')),
  PRIMARY KEY(student_id,unit_id,code)
);
CREATE TABLE student_objective_progress (
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL REFERENCES learning_units(id) ON DELETE RESTRICT,
  objective_key TEXT NOT NULL,
  mastery REAL NOT NULL CHECK(mastery BETWEEN 0 AND 100),
  mastery_status TEXT NOT NULL CHECK(mastery_status IN ('provisional','confirmed','needs_review')),
  latest_score REAL NOT NULL CHECK(latest_score BETWEEN 0 AND 100),
  last_studied_at TEXT NOT NULL,
  next_review_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(student_id,unit_id,objective_key)
);
CREATE TRIGGER planner_unit_progress_insert AFTER INSERT ON student_unit_progress
BEGIN UPDATE students SET planner_revision=planner_revision+1 WHERE id=NEW.student_id; END;
CREATE TRIGGER planner_unit_progress_update AFTER UPDATE ON student_unit_progress
BEGIN UPDATE students SET planner_revision=planner_revision+1 WHERE id=NEW.student_id; END;
