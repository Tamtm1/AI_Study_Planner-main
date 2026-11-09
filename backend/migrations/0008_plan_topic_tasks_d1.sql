-- Link generated tasks to the grade-specific curriculum and selected subject.
ALTER TABLE study_tasks ADD COLUMN subject_id TEXT REFERENCES subjects(id);
ALTER TABLE study_tasks ADD COLUMN curriculum_topic_id TEXT REFERENCES curriculum_topics(id);
ALTER TABLE study_tasks ADD COLUMN reason_code TEXT;
CREATE INDEX IF NOT EXISTS idx_study_tasks_curriculum_topic
ON study_tasks(curriculum_topic_id, status);
