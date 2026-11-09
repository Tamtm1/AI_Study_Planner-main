/**
 * Study Task & SM-2 Types
 * Strictly modular & < 200 lines
 */
export type TaskType = "study" | "review" | "homework" | "practice" | "exam_prep";
export type TaskStatus = "pending" | "in_progress" | "completed" | "missed" | "skipped" | "rescheduled";
export type StudyMethod = "active_recall" | "worked_example" | "practice_questions" | "flashcards" | "spaced_practice" | "concept_map" | "self_explanation";

export interface StudyTask {
  id: string;
  planId: string;
  title: string;
  subject: string;
  taskType: TaskType;
  status: TaskStatus;
  scheduledStart: string; // ISO datetime or "YYYY-MM-DD HH:mm"
  scheduledEnd: string;
  estimatedMinutes: number;
  actualMinutes?: number;
  priority: 1 | 2 | 3 | 4 | 5; // 1 lowest, 5 highest
  dayKey?: "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
  
  // SM-2 Spaced Repetition details
  sm2Repetitions?: number;
  sm2EaseFactor?: number;
  sm2IntervalDays?: number;
  nextReviewDate?: string;
  difficultyRating?: number; // 1-5 user rating
  feedbackNote?: string;
  studyMethod?: StudyMethod;
  studyDescription?: string;
  aiReason?: string;
  aiStatus?: "generated" | "fallback";
  learningUnitId?: string;
  learningUnitVersionId?: string;
  completionPolicy?: string;
}

export interface TaskFilterOptions {
  status?: TaskStatus | "all";
  subject?: string | "all";
  taskType?: TaskType | "all";
  searchQuery?: string;
}
