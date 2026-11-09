import api from "@/lib/axios";

export type TaskStatus = "pending" | "in_progress" | "completed" | "missed" | "skipped" | "rescheduled";
export type StudyMethod = "active_recall" | "worked_example" | "practice_questions" | "flashcards" | "spaced_practice" | "concept_map" | "self_explanation";
export interface StudentTask {
  id: string;
  plan_id: string;
  title: string;
  task_type: "study" | "review" | "homework" | "practice" | "exam_prep";
  status: TaskStatus;
  scheduled_start: string;
  scheduled_end: string;
  estimated_minutes: number;
  actual_minutes: number | null;
  priority: number;
  subject_id: string | null;
  subject_name: string | null;
  curriculum_topic_id: string | null;
  topic_title: string | null;
  learning_objective: string | null;
  reason_code: string | null;
  method: StudyMethod;
  description: string;
  ai_reason: string | null;
  ai_status: "generated" | "fallback";
  completed_at: string | null;
  difficulty_rating: number | null;
  confidence_rating: number | null;
  feedback_note: string | null;
  next_review_at: string | null;
  learning_unit_id?: string | null;
  learning_unit_version_id?: string | null;
  learning_unit_title?: string | null;
  completion_policy?: string;
}

export interface TaskActionResult {
  task_id: string;
  status: TaskStatus;
  idempotent: boolean;
  mastery: number | null;
  next_review_at: string | null;
}

export interface TaskFeedback {
  event_id: string;
  actual_minutes: number;
  difficulty_rating: number;
  confidence_rating: number;
  feedback_note?: string;
}

const unwrap = <T>(response: { data: { data: T } }): T => response.data.data;

export const tasksApi = {
  list: async (studentId: string, from: string, to: string) =>
    unwrap<StudentTask[]>(await api.get(`/api/v1/students/${studentId}/tasks`, { params: { from, to } })),
  today: async (studentId: string) =>
    unwrap<StudentTask[]>(await api.get(`/api/v1/students/${studentId}/tasks/today`)),
  start: async (taskId: string, eventId: string) =>
    unwrap<TaskActionResult>(await api.post(`/api/v1/study-tasks/${taskId}/start`, { event_id: eventId })),
  complete: async (taskId: string, feedback: TaskFeedback) =>
    unwrap<TaskActionResult>(await api.post(`/api/v1/study-tasks/${taskId}/complete`, feedback)),
  skip: async (taskId: string, eventId: string, feedback_note?: string) =>
    unwrap<TaskActionResult>(await api.post(`/api/v1/study-tasks/${taskId}/skip`, { event_id: eventId, feedback_note })),
  reschedule: async (taskId: string, event_id: string, scheduled_start: string) =>
    unwrap<TaskActionResult>(await api.post(`/api/v1/study-tasks/${taskId}/reschedule`, { event_id, scheduled_start })),
};
