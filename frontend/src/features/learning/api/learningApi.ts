import api from "@/lib/axios";
import type { StudentTask } from "@/features/student/api/tasksApi";

export type LearningStep = "overview" | "warmup" | "lesson" | "practice" | "exit" | "reflection" | "result";
export type Answer = string | number | string[] | Record<string, string>;
export interface LearningQuestion {
  id: string;
  type: "single_choice" | "multi_choice" | "numeric" | "short_fill" | "ordering" | "matching" | "short_answer";
  stage: "warmup" | "practice" | "exit";
  objective_key: string;
  prompt: string;
  options?: Array<{ id: string; text: string }>;
  pairs?: Array<{ id: string; text: string }>;
  left_items?: Array<{ id: string; text: string }>;
  right_items?: Array<{ id: string; text: string }>;
  weight: number;
  required: boolean;
}
export interface LearningBlock {
  id: string;
  type: string;
  title: string;
  body: string;
  items?: Array<{ id?: string; front?: string; back?: string; title?: string; text?: string; body?: string }> | string[];
  required?: boolean;
}
export interface LearningAttempt {
  id: string;
  state: "in_progress" | "submitted" | "graded" | "abandoned";
  step: LearningStep;
  revision: number;
  active_seconds?: number;
  automatic_score?: number | null;
  review_status?: "none" | "pending" | "completed" | "revision_requested";
  review_revision?: number;
  score_source?: string;
  responses: Array<{ question_id: string; response: Answer; hint_count?: number }>;
  completed_blocks: string[];
  score: number | null;
  next_review_at?: string | null;
  mastery_status?: string;
}
export interface LearningSession {
  task: StudentTask;
  unit: {
    id: string; version_id: string; title: string;
    objectives: Array<{ key: string; text: string }>;
    blocks: LearningBlock[];
    estimated_minutes: number;
    source_manifest?: Array<{ title?: string; name?: string; url?: string }> | Record<string, unknown>;
    status?: string;
  };
  questions: LearningQuestion[];
  attempt: LearningAttempt | null;
  completion_policy: string;
}
export interface LearningResult {
  attempt_id: string; state: string; score: number | null;
  automatic_score?: number | null;
  review_status?: LearningAttempt["review_status"];
  score_source?: string;
  active_seconds?: number;
  attempt_number?: number;
  reviews?: Array<{ decision: string; note: string; created_at: string; rubric_version: string }>;
  objective_scores: Array<{ key: string; text?: string; score: number | null }>;
  questions: Array<{ question_id: string; prompt: string; response: Answer; type?: LearningQuestion["type"]; options?: LearningQuestion["options"]; items?: LearningQuestion["options"]; left_items?: LearningQuestion["left_items"]; right_items?: LearningQuestion["right_items"]; unit?: string; correct: boolean | null; score: number | null; explanation: string }>;
  mastery: number | null; next_review_at: string | null; mastery_status: string;
  evidence_type?: string;
}
export interface LearningStatus {
  enabled: boolean; content_preview: boolean;
  authoring: { state: string; configured: boolean };
  tutor: { state: string; configured: boolean; max_requests_per_attempt: number };
  model?: string;
}
export interface LearningReport {
  summary: { started_attempts: number; submitted_attempts: number; graded_attempts: number; assessment_average: number | null; provisional_topics: number; confirmed_topics: number; hints_used: number; pending_reviews?: number; interaction_seconds?: number };
  attempts: Array<{ attempt_id: string; task_id: string; title: string; subject_name?: string; score: number | null; automatic_score?: number | null; review_status?: LearningAttempt["review_status"]; score_source?: string; active_seconds?: number; attempt_number?: number; state: string; mastery_status?: string; next_review_at?: string | null; hint_count?: number; completed_at?: string | null }>;
  objectives?: Array<{ key: string; text: string; unit_id?: string; unit_title?: string; mastery: number | null; mastery_status: string; next_review_at?: string | null }>;
  analytics?: { starts: number; submissions: number; abandoned: number; still_open: number; review_completed: number; hints: number; interaction_seconds: number; content_errors: number; tutor: { scope: string; requests: number; success: number; fallback: number; average_latency_ms: number | null } };
  review_queue?: LearningReport["attempts"];
}
export interface ReviewDetails {
  attempt_id: string; version_id: string; content_hash: string; review_status: string; revision: number;
  questions: Array<{ question_id: string; prompt: string; response: Answer; criteria: Array<{ key: string; text: string; max_score: number }> }>;
  history: Array<{ id: string; decision: string; note: string; created_at: string; source: string }>;
}
export interface ReviewInput {
  event_id: string; version_id: string; revision: number; decision: "completed" | "revision_requested";
  criteria: Array<{ question_id: string; key: string; score: number }>; note: string;
}
export interface LearningCatalogUnit { id: string; topic_id: string; title: string; version_id: string; estimated_minutes: number; status: "published" | "preview"; completion_policy: string; objectives: Array<{ key: string; text: string }>; mastery: number | null; mastery_status: string; next_review_at?: string | null; locked?: boolean; missing_prerequisites?: Array<{code: string; title: string}> }
export interface TutorReply { model?: string; text: string; source: "gemini" | "fallback"; remaining_requests?: number; reason?: string; follow_up?: string; advisory_only?: boolean; needs_review?: boolean; assessments?: Array<{ question_id: string; confidence: number; criteria: Array<{ key: string; score: number; evidence: string; feedback: string }> }> }
const unwrap = <T>(response: { data: { data: T } }): T => response.data.data;
export const learningApi = {
  session: async (id: string) => unwrap<LearningSession>(await api.get(`/api/v1/study-tasks/${id}/learning-session`)),
  start: async (id: string, event_id: string, retry = false) => unwrap<LearningAttempt | { attempt: LearningAttempt }>(await api.post(`/api/v1/study-tasks/${id}/attempts`, { event_id, retry })),
  attempt: async (id: string) => unwrap<LearningAttempt | { attempt: LearningAttempt }>(await api.get(`/api/v1/learning-attempts/${id}`)),
  checkpoint: async (id: string, value: { event_id: string; revision: number; step: LearningStep; completed_blocks: string[] }) => unwrap<LearningAttempt | { attempt: LearningAttempt }>(await api.put(`/api/v1/learning-attempts/${id}/checkpoint`, value)),
  heartbeat: async (id: string, value: { event_id: string; client_id: string; elapsed_seconds: number; active: boolean }) => unwrap<{ active_seconds: number } | { attempt: LearningAttempt }>(await api.post(`/api/v1/learning-attempts/${id}/heartbeat`, value)),
  reviewDetails: async (id: string) => unwrap<ReviewDetails>(await api.get(`/api/v1/learning-attempts/${id}/review`)),
  review: async (id: string, value: ReviewInput) => unwrap<{ attempt: LearningAttempt }>(await api.post(`/api/v1/learning-attempts/${id}/review`, value)),
  response: async (id: string, value: { event_id: string; revision: number; question_id: string; response: Answer }) => unwrap<LearningAttempt | { attempt: LearningAttempt }>(await api.post(`/api/v1/learning-attempts/${id}/responses`, value)),
  hint: async (id: string, questionId: string, event_id: string) => unwrap<{ text: string; hint?: string; hint_count?: number; revision?: number; attempt?: LearningAttempt }>(await api.post(`/api/v1/learning-attempts/${id}/questions/${questionId}/hint`, { event_id })),
  submit: async (id: string, value: { event_id: string; confidence_rating?: number; difficulty_rating?: number }) => unwrap<LearningResult | { attempt: LearningAttempt; result?: LearningResult }>(await api.post(`/api/v1/learning-attempts/${id}/submit`, value)),
  result: async (id: string) => unwrap<LearningResult>(await api.get(`/api/v1/learning-attempts/${id}/result`)),
  tutor: async (id: string, value: { event_id: string; action: "explain" | "example" | "hint" | "feedback"; message?: string }) => unwrap<TutorReply>(await api.post(`/api/v1/learning-attempts/${id}/tutor`, value)),
  report: async (id: string, from: string, to: string) => unwrap<LearningReport>(await api.get(`/api/v1/students/${id}/learning-report`, { params: { from, to } })),
  status: async () => unwrap<LearningStatus>(await api.get("/api/v1/learning/status")),
  catalog: async (studentId: string) => unwrap<{ units: LearningCatalogUnit[] }>(await api.get("/api/v1/learning/catalog", { params: { student_id: studentId } })),
};
export const attemptValue = (value: LearningAttempt | { attempt: LearningAttempt }) => "attempt" in value ? value.attempt : value;
export const isInteractiveTask = (task: { completion_policy?: string; learning_unit_version_id?: string | null }) => Boolean(task.learning_unit_version_id) || ["interactive", "assessment", "assessment_required", "activity_evidence", "evidence_required", "evidence_v2"].includes(task.completion_policy ?? "");
