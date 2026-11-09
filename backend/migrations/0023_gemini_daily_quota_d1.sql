-- Count attempted Gemini planner requests per student and UTC day.
CREATE TABLE IF NOT EXISTS gemini_daily_quota (
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    usage_date TEXT NOT NULL,
    used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
    PRIMARY KEY (student_id, usage_date)
);
