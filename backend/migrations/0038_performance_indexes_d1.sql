-- ==============================================================================
-- Migration 0038: High-Performance Database Indexes for Study Planner & Analytics
-- Optimizes queries for Dashboard, Task Queue, Weekly Plan Generation & Progress
-- ==============================================================================

-- 1. Study Plans Indexes
CREATE INDEX IF NOT EXISTS idx_study_plans_student ON study_plans(student_id);
CREATE INDEX IF NOT EXISTS idx_study_plans_student_start ON study_plans(student_id, start_date);
CREATE INDEX IF NOT EXISTS idx_study_plans_student_status ON study_plans(student_id, status);

-- 2. Study Tasks Indexes (Highest frequency read/write queries)
CREATE INDEX IF NOT EXISTS idx_study_tasks_plan ON study_tasks(study_plan_id);
CREATE INDEX IF NOT EXISTS idx_study_tasks_plan_start ON study_tasks(study_plan_id, scheduled_start);
CREATE INDEX IF NOT EXISTS idx_study_tasks_plan_status ON study_tasks(study_plan_id, status);
CREATE INDEX IF NOT EXISTS idx_study_tasks_subject ON study_tasks(subject_id);
CREATE INDEX IF NOT EXISTS idx_study_tasks_scheduled_start ON study_tasks(scheduled_start);
CREATE INDEX IF NOT EXISTS idx_study_tasks_status ON study_tasks(status);

-- 3. Timetable & Schedule Indexes
CREATE INDEX IF NOT EXISTS idx_timetable_slots_student_type ON timetable_slots(student_id, slot_type);
CREATE INDEX IF NOT EXISTS idx_timetable_slots_student_day ON timetable_slots(student_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_extra_classes_student ON extra_classes(student_id);

-- 4. Parent-Student Relationship
CREATE INDEX IF NOT EXISTS idx_parent_student_links_parent ON parent_student_links(parent_id);
CREATE INDEX IF NOT EXISTS idx_parent_student_links_student ON parent_student_links(student_id);
CREATE INDEX IF NOT EXISTS idx_parent_student_links_composite ON parent_student_links(parent_id, student_id);

-- 5. Student Subjects & Goals
CREATE INDEX IF NOT EXISTS idx_student_subjects_student ON student_subjects(student_id);
CREATE INDEX IF NOT EXISTS idx_student_subjects_subject ON student_subjects(subject_id);
CREATE INDEX IF NOT EXISTS idx_goals_student_status ON goals(student_id, status);
CREATE INDEX IF NOT EXISTS idx_goals_subject ON goals(subject_id);

-- 6. Curriculum Hierarchy
CREATE INDEX IF NOT EXISTS idx_subjects_grade ON subjects(grade);
CREATE INDEX IF NOT EXISTS idx_chapters_subject ON chapters(subject_id, order_index);
CREATE INDEX IF NOT EXISTS idx_lessons_chapter ON lessons(chapter_id, order_index);
CREATE INDEX IF NOT EXISTS idx_topics_lesson ON topics(lesson_id, order_index);
CREATE INDEX IF NOT EXISTS idx_knowledge_points_topic ON knowledge_points(topic_id);
CREATE INDEX IF NOT EXISTS idx_task_histories_task ON task_histories(task_id);
CREATE INDEX IF NOT EXISTS idx_task_histories_student ON task_histories(student_id);

