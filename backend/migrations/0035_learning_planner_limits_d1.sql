-- Daily density is independent from the existing minute budget.
ALTER TABLE student_settings ADD COLUMN max_daily_sessions INTEGER NOT NULL DEFAULT 3
  CHECK(max_daily_sessions BETWEEN 1 AND 8);
ALTER TABLE student_settings ADD COLUMN max_new_units_per_subject_per_day INTEGER NOT NULL DEFAULT 1
  CHECK(max_new_units_per_subject_per_day BETWEEN 1 AND 3);

CREATE TRIGGER learning_task_assignment_insert BEFORE INSERT ON study_tasks
WHEN NEW.completion_policy != 'legacy_self_report' AND NOT EXISTS(
  SELECT 1 FROM learning_units u JOIN learning_unit_versions v ON v.unit_id=u.id
  WHERE u.id=NEW.learning_unit_id AND u.topic_id=NEW.curriculum_topic_id
  AND v.id=NEW.learning_unit_version_id AND v.content_hash=NEW.content_snapshot_hash
  AND v.status IN ('published','draft') AND u.is_active=1)
BEGIN SELECT RAISE(ABORT,'invalid_learning_assignment'); END;
CREATE TRIGGER learning_task_assignment_update BEFORE UPDATE OF learning_unit_id,learning_unit_version_id,
  completion_policy,content_snapshot_hash,curriculum_topic_id ON study_tasks
WHEN NEW.completion_policy != 'legacy_self_report' AND NOT EXISTS(
  SELECT 1 FROM learning_units u JOIN learning_unit_versions v ON v.unit_id=u.id
  WHERE u.id=NEW.learning_unit_id AND u.topic_id=NEW.curriculum_topic_id
  AND v.id=NEW.learning_unit_version_id AND v.content_hash=NEW.content_snapshot_hash
  AND v.status IN ('published','draft') AND u.is_active=1)
BEGIN SELECT RAISE(ABORT,'invalid_learning_assignment'); END;
CREATE TRIGGER learning_task_version_pinned BEFORE UPDATE OF learning_unit_id,learning_unit_version_id,
  completion_policy,content_snapshot_hash,curriculum_topic_id ON study_tasks
WHEN EXISTS(SELECT 1 FROM learning_attempts WHERE task_id=OLD.id) AND (
  NEW.learning_unit_id IS NOT OLD.learning_unit_id OR NEW.learning_unit_version_id IS NOT OLD.learning_unit_version_id
  OR NEW.completion_policy IS NOT OLD.completion_policy OR NEW.content_snapshot_hash IS NOT OLD.content_snapshot_hash
  OR NEW.curriculum_topic_id IS NOT OLD.curriculum_topic_id)
BEGIN SELECT RAISE(ABORT,'learning_attempt_version_pinned'); END;
