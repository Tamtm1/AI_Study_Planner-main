-- Sprint 2 planner inputs. Keep legacy curriculum/timetable rows intact.
ALTER TABLE subjects ADD COLUMN code TEXT;
ALTER TABLE subjects ADD COLUMN curriculum_version TEXT;
ALTER TABLE subjects ADD COLUMN source_url TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_subjects_grade_code ON subjects(grade, code) WHERE code IS NOT NULL;

CREATE TABLE IF NOT EXISTS student_subjects (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    subject_id TEXT NOT NULL REFERENCES subjects(id),
    strength_level INTEGER CHECK(strength_level BETWEEN 1 AND 5),
    target_level INTEGER CHECK(target_level BETWEEN 1 AND 5),
    is_weak_subject INTEGER NOT NULL DEFAULT 0 CHECK(is_weak_subject IN (0, 1)),
    is_goal_subject INTEGER NOT NULL DEFAULT 0 CHECK(is_goal_subject IN (0, 1)),
    priority_override INTEGER CHECK(priority_override BETWEEN 0 AND 100),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(student_id, subject_id)
);
CREATE INDEX IF NOT EXISTS idx_student_subjects_student ON student_subjects(student_id);

CREATE TABLE IF NOT EXISTS curriculum_topics (
    id TEXT PRIMARY KEY,
    grade INTEGER NOT NULL CHECK(grade BETWEEN 6 AND 9),
    subject_id TEXT NOT NULL REFERENCES subjects(id),
    title TEXT NOT NULL,
    description TEXT,
    learning_objective TEXT NOT NULL,
    estimated_minutes INTEGER NOT NULL CHECK(estimated_minutes > 0),
    parent_topic_id TEXT REFERENCES curriculum_topics(id),
    semester INTEGER CHECK(semester IN (1, 2)),
    order_index INTEGER NOT NULL DEFAULT 0,
    curriculum_version TEXT NOT NULL,
    source_url TEXT NOT NULL,
    review_status TEXT NOT NULL DEFAULT 'draft' CHECK(review_status IN ('draft', 'verified')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_curriculum_topics_grade_subject
ON curriculum_topics(grade, subject_id, review_status, order_index);

CREATE TABLE IF NOT EXISTS school_schedules (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    subject_id TEXT REFERENCES subjects(id),
    subject_name TEXT NOT NULL,
    weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK(start_time < end_time)
);
CREATE INDEX IF NOT EXISTS idx_school_schedules_student_day ON school_schedules(student_id, weekday, start_time);
INSERT OR IGNORE INTO school_schedules (id, student_id, subject_name, weekday, start_time, end_time, created_at, updated_at)
SELECT id, student_id, COALESCE(subject_name, 'Môn học ở trường'),
  CASE day_of_week WHEN 'monday' THEN 0 WHEN 'tuesday' THEN 1 WHEN 'wednesday' THEN 2
    WHEN 'thursday' THEN 3 WHEN 'friday' THEN 4 WHEN 'saturday' THEN 5 ELSE 6 END,
  start_time, end_time, created_at, updated_at
FROM timetable_slots WHERE slot_type = 'school';

ALTER TABLE extra_classes ADD COLUMN subject_id TEXT REFERENCES subjects(id);
CREATE INDEX IF NOT EXISTS idx_extra_classes_student_day ON extra_classes(student_id, day_of_week, start_time);

CREATE TABLE IF NOT EXISTS available_times (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK(start_time < end_time)
);
CREATE INDEX IF NOT EXISTS idx_available_times_student_day ON available_times(student_id, weekday, start_time);

CREATE TABLE IF NOT EXISTS blocked_times (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    label TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK(start_time < end_time)
);
CREATE INDEX IF NOT EXISTS idx_blocked_times_student_day ON blocked_times(student_id, weekday, start_time);

CREATE TABLE IF NOT EXISTS student_settings (
    student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
    sleep_start TEXT NOT NULL DEFAULT '22:00',
    sleep_end TEXT NOT NULL DEFAULT '06:30',
    max_daily_minutes INTEGER NOT NULL DEFAULT 120 CHECK(max_daily_minutes BETWEEN 15 AND 480),
    session_minutes INTEGER NOT NULL DEFAULT 30 CHECK(session_minutes BETWEEN 15 AND 120),
    break_minutes INTEGER NOT NULL DEFAULT 10 CHECK(break_minutes BETWEEN 0 AND 60),
    max_continuous_minutes INTEGER NOT NULL DEFAULT 60 CHECK(max_continuous_minutes BETWEEN 15 AND 240),
    minimum_session_minutes INTEGER NOT NULL DEFAULT 15 CHECK(minimum_session_minutes BETWEEN 10 AND 60),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK(minimum_session_minutes <= session_minutes),
    CHECK(session_minutes <= max_continuous_minutes),
    CHECK(session_minutes <= max_daily_minutes)
);
INSERT OR IGNORE INTO student_settings (student_id) SELECT id FROM students;

-- A student's windows of the same type cannot overlap; touching endpoints are allowed.
CREATE TRIGGER IF NOT EXISTS trg_school_schedules_no_overlap_insert BEFORE INSERT ON school_schedules
WHEN EXISTS (SELECT 1 FROM school_schedules x WHERE x.student_id = NEW.student_id AND x.weekday = NEW.weekday
  AND NEW.start_time < x.end_time AND NEW.end_time > x.start_time)
BEGIN SELECT RAISE(ABORT, 'schedule_conflict'); END;
CREATE TRIGGER IF NOT EXISTS trg_school_schedules_no_overlap_update BEFORE UPDATE OF weekday, start_time, end_time ON school_schedules
WHEN EXISTS (SELECT 1 FROM school_schedules x WHERE x.id <> NEW.id AND x.student_id = NEW.student_id AND x.weekday = NEW.weekday
  AND NEW.start_time < x.end_time AND NEW.end_time > x.start_time)
BEGIN SELECT RAISE(ABORT, 'schedule_conflict'); END;
CREATE TRIGGER IF NOT EXISTS trg_available_times_no_overlap_insert BEFORE INSERT ON available_times
WHEN EXISTS (SELECT 1 FROM available_times x WHERE x.student_id = NEW.student_id AND x.weekday = NEW.weekday
  AND NEW.start_time < x.end_time AND NEW.end_time > x.start_time)
BEGIN SELECT RAISE(ABORT, 'schedule_conflict'); END;
CREATE TRIGGER IF NOT EXISTS trg_available_times_no_overlap_update BEFORE UPDATE OF weekday, start_time, end_time ON available_times
WHEN EXISTS (SELECT 1 FROM available_times x WHERE x.id <> NEW.id AND x.student_id = NEW.student_id AND x.weekday = NEW.weekday
  AND NEW.start_time < x.end_time AND NEW.end_time > x.start_time)
BEGIN SELECT RAISE(ABORT, 'schedule_conflict'); END;
CREATE TRIGGER IF NOT EXISTS trg_blocked_times_no_overlap_insert BEFORE INSERT ON blocked_times
WHEN EXISTS (SELECT 1 FROM blocked_times x WHERE x.student_id = NEW.student_id AND x.weekday = NEW.weekday
  AND NEW.start_time < x.end_time AND NEW.end_time > x.start_time)
BEGIN SELECT RAISE(ABORT, 'schedule_conflict'); END;
CREATE TRIGGER IF NOT EXISTS trg_blocked_times_no_overlap_update BEFORE UPDATE OF weekday, start_time, end_time ON blocked_times
WHEN EXISTS (SELECT 1 FROM blocked_times x WHERE x.id <> NEW.id AND x.student_id = NEW.student_id AND x.weekday = NEW.weekday
  AND NEW.start_time < x.end_time AND NEW.end_time > x.start_time)
BEGIN SELECT RAISE(ABORT, 'schedule_conflict'); END;
CREATE TRIGGER IF NOT EXISTS trg_extra_classes_no_overlap_insert BEFORE INSERT ON extra_classes
WHEN EXISTS (SELECT 1 FROM extra_classes x WHERE x.student_id = NEW.student_id AND x.day_of_week = NEW.day_of_week
  AND x.is_active = 1 AND NEW.is_active = 1 AND NEW.start_time < x.end_time AND NEW.end_time > x.start_time)
BEGIN SELECT RAISE(ABORT, 'schedule_conflict'); END;
CREATE TRIGGER IF NOT EXISTS trg_extra_classes_no_overlap_update BEFORE UPDATE OF day_of_week, start_time, end_time, is_active ON extra_classes
WHEN EXISTS (SELECT 1 FROM extra_classes x WHERE x.id <> NEW.id AND x.student_id = NEW.student_id AND x.day_of_week = NEW.day_of_week
  AND x.is_active = 1 AND NEW.is_active = 1 AND NEW.start_time < x.end_time AND NEW.end_time > x.start_time)
BEGIN SELECT RAISE(ABORT, 'schedule_conflict'); END;
