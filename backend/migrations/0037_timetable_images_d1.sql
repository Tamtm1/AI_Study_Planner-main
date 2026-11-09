-- Timetable Images tracking for AI Timetable OCR & Synchronization
CREATE TABLE IF NOT EXISTS timetable_images (
  student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  public_id TEXT,
  title TEXT,
  school_year TEXT,
  class_name TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_timetable_images_student ON timetable_images(student_id);

