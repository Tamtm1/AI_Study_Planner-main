ALTER TABLE study_tasks ADD COLUMN completed_at TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_task_histories_one_completion
ON task_histories(task_id) WHERE status = 'completed';
CREATE INDEX IF NOT EXISTS idx_goals_student ON goals(student_id, status);
