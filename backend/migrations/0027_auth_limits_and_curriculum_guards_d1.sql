-- Only opaque HMAC bucket keys are stored; no email/IP or password is retained.
CREATE TABLE auth_attempt_buckets (
  bucket_key TEXT NOT NULL CHECK(length(bucket_key) = 64),
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL CHECK(attempts > 0),
  expires_at INTEGER NOT NULL,
  PRIMARY KEY(bucket_key, window_start)
);
CREATE INDEX idx_auth_attempt_expiry ON auth_attempt_buckets(expires_at);

CREATE TRIGGER IF NOT EXISTS selection_has_active_tasks BEFORE DELETE ON student_subjects
WHEN EXISTS (
  SELECT 1 FROM study_tasks t JOIN study_plans p ON p.id = t.study_plan_id
  WHERE p.student_id = OLD.student_id AND p.status = 'active'
    AND t.subject_id = OLD.subject_id AND t.status IN ('pending', 'in_progress')
)
BEGIN SELECT RAISE(ABORT, 'subject_has_active_tasks'); END;

-- Enforce assignment inside the write transaction, even if the branch/grade changed
-- after FastAPI loaded its snapshot or after the Worker checked the submitted pairs.
CREATE TRIGGER task_curriculum_matches_selection BEFORE INSERT ON study_tasks
WHEN NEW.curriculum_topic_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM study_plans p JOIN students s ON s.id = p.student_id
  JOIN student_subjects ss ON ss.student_id = s.id AND ss.subject_id = NEW.subject_id
  JOIN curriculum_topics ct ON ct.id = NEW.curriculum_topic_id
  WHERE p.id = NEW.study_plan_id AND ct.subject_id = NEW.subject_id AND ct.grade = s.grade
    AND ct.review_status = 'verified'
    AND (ct.curriculum_variant_id IS NULL OR ct.curriculum_variant_id = ss.curriculum_variant_id)
)
BEGIN SELECT RAISE(ABORT, 'invalid_curriculum_assignment'); END;
