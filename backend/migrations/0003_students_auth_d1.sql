-- Add child profiles without rebuilding the existing FK graph.
-- A parent-created child has an inactive user until credentials are provisioned.
ALTER TABLE students ADD COLUMN display_name TEXT;
ALTER TABLE students ADD COLUMN timezone TEXT NOT NULL DEFAULT 'Asia/Ho_Chi_Minh';
ALTER TABLE students ADD COLUMN account_provisioned INTEGER NOT NULL DEFAULT 1 CHECK(account_provisioned IN (0, 1));
ALTER TABLE students ADD COLUMN archived_at TEXT;
UPDATE students SET display_name = (SELECT full_name FROM users WHERE users.id = students.user_id)
WHERE display_name IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_parent_student_link_unique
ON parent_student_links(parent_id, student_id);
CREATE INDEX IF NOT EXISTS idx_students_active_user ON students(user_id, archived_at);
CREATE TRIGGER IF NOT EXISTS trg_students_grade_insert
BEFORE INSERT ON students WHEN NEW.grade IS NOT NULL AND (NEW.grade < 6 OR NEW.grade > 9)
BEGIN SELECT RAISE(ABORT, 'grade must be 6 through 9'); END;
CREATE TRIGGER IF NOT EXISTS trg_students_grade_update
BEFORE UPDATE OF grade ON students WHEN NEW.grade IS NOT NULL AND (NEW.grade < 6 OR NEW.grade > 9)
BEGIN SELECT RAISE(ABORT, 'grade must be 6 through 9'); END;

CREATE TABLE IF NOT EXISTS refresh_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at INTEGER NOT NULL,
    revoked_at TEXT,
    replaced_by TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_refresh_sessions_user ON refresh_sessions(user_id, revoked_at);
