-- A selection uses common topics plus at most one school-selected branch.
-- Existing selections remain on the common curriculum; no progress is deleted.
CREATE TABLE curriculum_variants (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES subjects(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_reference TEXT NOT NULL,
  UNIQUE(subject_id, code)
);

ALTER TABLE curriculum_topics ADD COLUMN curriculum_variant_id TEXT REFERENCES curriculum_variants(id);
ALTER TABLE curriculum_topics ADD COLUMN source_reference TEXT;
ALTER TABLE curriculum_topics ADD COLUMN source_reviewed_on TEXT;
ALTER TABLE student_subjects ADD COLUMN curriculum_variant_id TEXT REFERENCES curriculum_variants(id);
CREATE INDEX idx_curriculum_topics_variant ON curriculum_topics(subject_id, curriculum_variant_id, order_index);

CREATE TRIGGER topic_variant_matches_subject_insert BEFORE INSERT ON curriculum_topics
WHEN NEW.curriculum_variant_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM curriculum_variants v WHERE v.id = NEW.curriculum_variant_id AND v.subject_id = NEW.subject_id
)
BEGIN SELECT RAISE(ABORT, 'curriculum_variant_mismatch'); END;
CREATE TRIGGER topic_variant_matches_subject_update BEFORE UPDATE OF curriculum_variant_id, subject_id ON curriculum_topics
WHEN NEW.curriculum_variant_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM curriculum_variants v WHERE v.id = NEW.curriculum_variant_id AND v.subject_id = NEW.subject_id
)
BEGIN SELECT RAISE(ABORT, 'curriculum_variant_mismatch'); END;
CREATE TRIGGER selection_variant_matches_subject_insert BEFORE INSERT ON student_subjects
WHEN NEW.curriculum_variant_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM curriculum_variants v WHERE v.id = NEW.curriculum_variant_id AND v.subject_id = NEW.subject_id
)
BEGIN SELECT RAISE(ABORT, 'curriculum_variant_mismatch'); END;
CREATE TRIGGER selection_variant_matches_subject_update BEFORE UPDATE OF curriculum_variant_id, subject_id ON student_subjects
WHEN NEW.curriculum_variant_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM curriculum_variants v WHERE v.id = NEW.curriculum_variant_id AND v.subject_id = NEW.subject_id
)
BEGIN SELECT RAISE(ABORT, 'curriculum_variant_mismatch'); END;

-- Prevent changing a branch while tasks from that branch are still active.
-- Finished/skipped tasks and student_topic_progress remain available as history.
CREATE TRIGGER selection_variant_has_active_tasks BEFORE UPDATE OF curriculum_variant_id ON student_subjects
WHEN NEW.curriculum_variant_id IS NOT OLD.curriculum_variant_id AND EXISTS (
  SELECT 1 FROM study_tasks t JOIN study_plans p ON p.id = t.study_plan_id
  JOIN curriculum_topics ct ON ct.id = t.curriculum_topic_id
  WHERE p.student_id = OLD.student_id AND p.status = 'active'
    AND t.subject_id = OLD.subject_id AND t.status IN ('pending', 'in_progress')
    AND ct.curriculum_variant_id IS NOT NULL AND ct.curriculum_variant_id IS NOT NEW.curriculum_variant_id
)
BEGIN SELECT RAISE(ABORT, 'variant_has_active_tasks'); END;

-- Grade changes must not leave actionable plans or progress cards for the old grade.
CREATE TRIGGER student_grade_has_active_plan BEFORE UPDATE OF grade ON students
WHEN NEW.grade != OLD.grade AND EXISTS (
  SELECT 1 FROM study_plans p JOIN study_tasks t ON t.study_plan_id = p.id
  WHERE p.student_id = OLD.id AND p.status = 'active' AND t.status IN ('pending', 'in_progress')
)
BEGIN SELECT RAISE(ABORT, 'grade_has_active_tasks'); END;
