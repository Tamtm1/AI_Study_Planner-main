-- Bound the total paid planner requests across all children of a parent account.
CREATE TABLE IF NOT EXISTS gemini_parent_daily_quota (
    actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    usage_date TEXT NOT NULL,
    used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
    PRIMARY KEY (actor_id, usage_date)
);
