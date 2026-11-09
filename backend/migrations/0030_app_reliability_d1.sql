-- Local reliability: serialize planning against its inputs and isolate task attempts.
ALTER TABLE students ADD COLUMN planner_revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE task_histories ADD COLUMN command_token TEXT;
ALTER TABLE study_tasks ADD COLUMN last_mutation_token TEXT;
ALTER TABLE users ADD COLUMN auth_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE refresh_sessions ADD COLUMN auth_version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE password_reset_tokens (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at INTEGER NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_password_reset_user ON password_reset_tokens(user_id, expires_at);

CREATE TRIGGER planner_student_profile AFTER UPDATE OF grade, timezone, learning_style ON students
WHEN NEW.grade IS NOT OLD.grade OR NEW.timezone IS NOT OLD.timezone OR NEW.learning_style IS NOT OLD.learning_style
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.id; END;

CREATE TRIGGER planner_school_schedules_insert AFTER INSERT ON school_schedules
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_school_schedules_delete AFTER DELETE ON school_schedules
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = OLD.student_id; END;
CREATE TRIGGER planner_school_schedules_update AFTER UPDATE ON school_schedules
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_extra_classes_insert AFTER INSERT ON extra_classes
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_extra_classes_delete AFTER DELETE ON extra_classes
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = OLD.student_id; END;
CREATE TRIGGER planner_extra_classes_update AFTER UPDATE ON extra_classes
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_available_times_insert AFTER INSERT ON available_times
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_available_times_delete AFTER DELETE ON available_times
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = OLD.student_id; END;
CREATE TRIGGER planner_available_times_update AFTER UPDATE ON available_times
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_blocked_times_insert AFTER INSERT ON blocked_times
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_blocked_times_delete AFTER DELETE ON blocked_times
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = OLD.student_id; END;
CREATE TRIGGER planner_blocked_times_update AFTER UPDATE ON blocked_times
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_student_settings_insert AFTER INSERT ON student_settings
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_student_settings_delete AFTER DELETE ON student_settings
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = OLD.student_id; END;
CREATE TRIGGER planner_student_settings_update AFTER UPDATE ON student_settings
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_student_subjects_insert AFTER INSERT ON student_subjects
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_student_subjects_delete AFTER DELETE ON student_subjects
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = OLD.student_id; END;
CREATE TRIGGER planner_student_subjects_update AFTER UPDATE ON student_subjects
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_goals_insert AFTER INSERT ON goals
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_goals_delete AFTER DELETE ON goals
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = OLD.student_id; END;
CREATE TRIGGER planner_goals_update AFTER UPDATE ON goals
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_student_topic_progress_insert AFTER INSERT ON student_topic_progress
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;
CREATE TRIGGER planner_student_topic_progress_delete AFTER DELETE ON student_topic_progress
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = OLD.student_id; END;
CREATE TRIGGER planner_student_topic_progress_update AFTER UPDATE ON student_topic_progress
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;

CREATE TRIGGER planner_task_insert AFTER INSERT ON study_tasks
BEGIN UPDATE students SET planner_revision = planner_revision + 1
  WHERE id = (SELECT student_id FROM study_plans WHERE id = NEW.study_plan_id); END;

CREATE TRIGGER planner_task_delete AFTER DELETE ON study_tasks
BEGIN UPDATE students SET planner_revision = planner_revision + 1
  WHERE id = (SELECT student_id FROM study_plans WHERE id = OLD.study_plan_id); END;

CREATE TRIGGER planner_task_update AFTER UPDATE ON study_tasks
BEGIN UPDATE students SET planner_revision = planner_revision + 1
  WHERE id = (SELECT student_id FROM study_plans WHERE id = NEW.study_plan_id); END;

CREATE TRIGGER planner_plan_status AFTER UPDATE OF status ON study_plans WHEN NEW.status IS NOT OLD.status
BEGIN UPDATE students SET planner_revision = planner_revision + 1 WHERE id = NEW.student_id; END;

CREATE UNIQUE INDEX idx_task_one_missed ON task_histories(task_id) WHERE status = 'missed';
CREATE TRIGGER record_missed_task AFTER UPDATE OF status ON study_tasks
WHEN NEW.status = 'missed' AND OLD.status != 'missed'
BEGIN
  INSERT OR IGNORE INTO task_histories(id, task_id, student_id, status)
  SELECT 'missed:' || NEW.id, NEW.id, sp.student_id, 'missed'
  FROM study_plans sp WHERE sp.id = NEW.study_plan_id;
END;

-- A password change invalidates existing access tokens, refresh sessions, and reset links.
CREATE TRIGGER invalidate_password_sessions AFTER UPDATE OF hashed_password ON users
WHEN NEW.hashed_password IS NOT OLD.hashed_password
BEGIN
  UPDATE users SET auth_version = auth_version + 1 WHERE id = NEW.id;
  UPDATE refresh_sessions SET revoked_at = datetime('now') WHERE user_id = NEW.id AND revoked_at IS NULL;
  UPDATE password_reset_tokens SET used_at = datetime('now') WHERE user_id = NEW.id AND used_at IS NULL;
END;

CREATE TRIGGER task_no_overlap_insert BEFORE INSERT ON study_tasks
WHEN NEW.status IN ('pending', 'in_progress', 'completed')
  AND EXISTS (SELECT 1 FROM study_plans np WHERE np.id = NEW.study_plan_id AND np.status IN ('active', 'completed'))
  AND EXISTS (
    SELECT 1 FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id
    WHERE t.id != NEW.id AND sp.student_id = (SELECT student_id FROM study_plans WHERE id = NEW.study_plan_id)
      AND (sp.status IN ('active', 'completed') OR (sp.status = 'archived' AND t.status = 'completed'))
      AND t.status IN ('pending', 'in_progress', 'completed')
      AND julianday(NEW.scheduled_start) < julianday(t.scheduled_end)
      AND julianday(NEW.scheduled_end) > julianday(t.scheduled_start)
  )
BEGIN SELECT RAISE(ABORT, 'task_schedule_conflict'); END;
CREATE TRIGGER task_no_overlap_update BEFORE UPDATE OF scheduled_start, scheduled_end, status, study_plan_id ON study_tasks
WHEN NEW.status IN ('pending', 'in_progress', 'completed')
  AND EXISTS (SELECT 1 FROM study_plans np WHERE np.id = NEW.study_plan_id AND np.status IN ('active', 'completed'))
  AND EXISTS (
    SELECT 1 FROM study_tasks t JOIN study_plans sp ON sp.id = t.study_plan_id
    WHERE t.id != NEW.id AND sp.student_id = (SELECT student_id FROM study_plans WHERE id = NEW.study_plan_id)
      AND (sp.status IN ('active', 'completed') OR (sp.status = 'archived' AND t.status = 'completed'))
      AND t.status IN ('pending', 'in_progress', 'completed')
      AND julianday(NEW.scheduled_start) < julianday(t.scheduled_end)
      AND julianday(NEW.scheduled_end) > julianday(t.scheduled_start)
  )
BEGIN SELECT RAISE(ABORT, 'task_schedule_conflict'); END;

