-- Sprint 5: optimistic/idempotent same-week plan regeneration.
ALTER TABLE study_plans ADD COLUMN last_generation_key TEXT;
ALTER TABLE study_plans ADD COLUMN last_generation_token TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_study_plans_last_generation_key
ON study_plans(last_generation_key) WHERE last_generation_key IS NOT NULL;
