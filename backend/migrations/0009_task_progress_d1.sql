-- Sprint 5: idempotent task events and per-student curriculum progress.
ALTER TABLE study_tasks ADD COLUMN started_at TEXT;
ALTER TABLE study_tasks ADD COLUMN skipped_at TEXT;

ALTER TABLE task_histories ADD COLUMN confidence_rating INTEGER
  CHECK(confidence_rating BETWEEN 1 AND 5);
ALTER TABLE task_histories ADD COLUMN idempotency_key TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_task_histories_idempotency_key
ON task_histories(idempotency_key) WHERE idempotency_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS student_topic_progress (
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    topic_id TEXT NOT NULL REFERENCES curriculum_topics(id) ON DELETE CASCADE,
    mastery REAL NOT NULL CHECK(mastery BETWEEN 0 AND 100),
    sessions_count INTEGER NOT NULL DEFAULT 0 CHECK(sessions_count >= 0),
    last_studied_at TEXT,
    next_review_at TEXT,
    last_confidence INTEGER CHECK(last_confidence BETWEEN 1 AND 5),
    last_difficulty INTEGER CHECK(last_difficulty BETWEEN 1 AND 5),
    algorithm_version TEXT NOT NULL DEFAULT 'confidence-v1',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY(student_id, topic_id)
);
CREATE INDEX IF NOT EXISTS idx_student_topic_progress_review
ON student_topic_progress(student_id, next_review_at);
