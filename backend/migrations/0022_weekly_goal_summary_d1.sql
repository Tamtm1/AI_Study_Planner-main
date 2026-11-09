-- Record the weekly target and any unmet minutes at the time a plan is made.
ALTER TABLE study_plans ADD COLUMN goal_summary_json TEXT
  CHECK(goal_summary_json IS NULL OR json_valid(goal_summary_json));
