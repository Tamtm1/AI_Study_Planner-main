-- Sprint 6: keep optional study-method suggestions with each fixed planner task.
ALTER TABLE study_tasks ADD COLUMN method TEXT NOT NULL DEFAULT 'active_recall'
  CHECK(method IN ('active_recall', 'worked_example', 'practice_questions', 'flashcards',
    'spaced_practice', 'concept_map', 'self_explanation'));
ALTER TABLE study_tasks ADD COLUMN description TEXT NOT NULL DEFAULT ''
  CHECK(length(description) <= 400);
ALTER TABLE study_tasks ADD COLUMN ai_reason TEXT
  CHECK(ai_reason IS NULL OR length(ai_reason) <= 180);
ALTER TABLE study_tasks ADD COLUMN ai_status TEXT NOT NULL DEFAULT 'fallback'
  CHECK(ai_status IN ('generated', 'fallback'));
