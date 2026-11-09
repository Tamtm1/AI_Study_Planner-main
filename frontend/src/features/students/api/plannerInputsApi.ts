import api from "@/lib/axios";

export interface Subject { id: string; code: string; name: string; grade: number; catalog_category: "required_subject" | "required_activity" | "elective_subject"; curriculum_version: string; source_url: string; verified_topic_count?: number }
export interface CurriculumTopic { id: string; grade: number; subject_id: string; title: string; learning_objective: string; estimated_minutes: number; semester: number | null; order_index: number; curriculum_version: string; source_url: string; review_status: "verified"; curriculum_variant_id: string | null; source_reference: string | null; source_reviewed_on: string | null }
export interface CurriculumVariant { id: string; code: string; name: string; topic_count: number; source_url: string; source_reference: string }
export interface Selection { id: string; subject_id: string; name: string; strength_level: number | null; target_level: number | null; is_weak_subject: number; is_goal_subject: number; priority_override: number | null; curriculum_variant_id: string | null; curriculum_variant_name: string | null }
export interface SelectionInput { subject_id: string; strength_level?: number | null; target_level?: number | null; is_weak_subject?: boolean; is_goal_subject?: boolean; priority_override?: number | null; curriculum_variant_id?: string | null }
export interface Goal { id: string; title: string; description: string | null; subject_id: string | null; priority: "low" | "medium" | "high" | "critical"; status: "active" | "completed" | "cancelled"; target_date: string | null; weekly_hours_target: number }
export interface GoalInput { title: string; description?: string | null; subject_id?: string | null; priority: "low" | "medium" | "high" | "critical"; target_date?: string | null; weekly_hours_target: number }
export type ScheduleKind = "school-schedule" | "extra-classes" | "availability" | "blocked-times";
export interface TimeSlot { id: string; weekday: number; start_time: string; end_time: string; subject_name?: string; subject_id?: string | null; label?: string }
export type SlotInput = Omit<TimeSlot, "id">;
export interface PlannerSettings { sleep_start: string; sleep_end: string; max_daily_minutes: number; session_minutes: number; break_minutes: number; max_continuous_minutes: number; minimum_session_minutes: number; max_daily_sessions?: number; max_new_units_per_subject_per_day?: number }
export interface PreviewWindow { start: string; end: string; minutes: number }
export interface DayPreview { date: string; free_windows: PreviewWindow[]; slots: PreviewWindow[]; planned_minutes: number }
export interface PreviewSubjectGoal { subject_id: string; subject_name: string; target_minutes: number }
export interface WeeklyPreview { student_id: string; timezone: string; week_start: string; week_end: string; status: "ready" | "no_valid_slots"; reason_code: string | null; days: DayPreview[]; total_slots: number; total_minutes: number; theoretical_minutes: number; feasible_minutes: number; input_revision: number; goal_source: "default" | "goal" | "subject_goals"; weekly_target_minutes: number; weekly_capacity_minutes: number; weekly_shortfall_minutes: number; subject_goals: PreviewSubjectGoal[] }
export type StudyMethod = "active_recall" | "worked_example" | "practice_questions" | "flashcards" | "spaced_practice" | "concept_map" | "self_explanation";
export interface GeneratedTask { id: string; subject_id: string; subject_name: string; topic_id: string; topic_title: string; learning_objective: string; start: string; end: string; planned_minutes: number; priority: number; reason_code: string; method: StudyMethod; description: string; ai_reason: string | null; ai_status: "generated" | "fallback"; status: "pending" | "in_progress" | "completed" | "skipped" | "missed" | "rescheduled"; learning_unit_id?: string | null; learning_unit_version_id?: string | null; learning_unit_title?: string | null; completion_policy?: string }
export interface SubjectGoalSummary { subject_id: string; subject_name: string; target_minutes: number; scheduled_minutes: number; shortfall_minutes: number }
export interface WeeklyGoalSummary { source: "default" | "goal" | "subject_goals"; target_minutes: number; scheduled_minutes: number; shortfall_minutes: number; shortfall_reason: "INSUFFICIENT_TIME" | "NO_ELIGIBLE_TOPICS" | "MINIMUM_SESSION" | "INSUFFICIENT_STUDY_CAPACITY" | "LEARNING_CONTENT_UNAVAILABLE" | null; subjects: SubjectGoalSummary[] }
export interface GeneratedPlan { id: string; student_id: string; week_start: string; week_end: string; planner_version: string; tasks: GeneratedTask[]; total_minutes: number; goal_summary: WeeklyGoalSummary | null }
export interface PlanSummary { id: string; student_id: string; week_start: string; week_end: string; status: "draft" | "active" | "completed" | "archived"; planner_version: string; task_count: number; total_minutes: number; created_at: string }
export interface ScannedSlot { weekday: number; session: "morning" | "afternoon"; period: number; start_time: string; end_time: string; subject_name: string; raw_text?: string | null }
export interface TimetableScanResult { image_url: string; public_id: string; title: string; grade?: number | null; class_name?: string | null; school_year?: string | null; slots: ScannedSlot[] }
export interface TimetableImageMeta { student_id: string; image_url: string; public_id?: string | null; title?: string | null; school_year?: string | null; class_name?: string | null; updated_at: string }

const data = <T>(response: { data: { data: T } }): T => response.data.data;
const base = (studentId: string) => `/api/v1/students/${studentId}`;

export const plannerInputsApi = {
  subjects: async (grade: number) => data<Subject[]>(await api.get(`/api/v1/subjects?grade=${grade}`)),
  curriculumTopics: async (grade: number, subjectId: string, variantId?: string | null) => data<CurriculumTopic[]>(await api.get(`/api/v1/curriculum/grades/${grade}/subjects/${subjectId}/topics`, { params: { curriculum_variant_id: variantId || undefined } })),
  curriculumVariants: async (grade: number, subjectId: string) => data<CurriculumVariant[]>(await api.get(`/api/v1/curriculum/grades/${grade}/subjects/${subjectId}/variants`)),
  selections: async (id: string) => data<Selection[]>(await api.get(`${base(id)}/subjects`)),
  addSelection: async (id: string, value: SelectionInput) => data<{ id: string }>(await api.post(`${base(id)}/subjects`, value)),
  updateSelection: async (id: string, selectionId: string, value: Omit<SelectionInput, "subject_id">) => data<{ id: string }>(await api.put(`${base(id)}/subjects/${selectionId}`, value)),
  deleteSelection: async (id: string, selectionId: string) => api.delete(`${base(id)}/subjects/${selectionId}`),
  goals: async (id: string) => data<Goal[]>(await api.get(`${base(id)}/goals`)),
  addGoal: async (id: string, value: GoalInput) => data<{ id: string }>(await api.post(`${base(id)}/goals`, value)),
  updateGoal: async (id: string, goalId: string, value: GoalInput) => data<{ id: string }>(await api.put(`${base(id)}/goals/${goalId}`, value)),
  goalStatus: async (id: string, goalId: string, status: Goal["status"]) => data<{ id: string; status: Goal["status"] }>(await api.patch(`${base(id)}/goals/${goalId}/status`, { status })),
  deleteGoal: async (id: string, goalId: string) => api.delete(`${base(id)}/goals/${goalId}`),
  slots: async (id: string, kind: ScheduleKind) => data<TimeSlot[]>(await api.get(`${base(id)}/${kind}`)),
  addSlot: async (id: string, kind: ScheduleKind, value: SlotInput) => data<{ id: string }>(await api.post(`${base(id)}/${kind}`, value)),
  updateSlot: async (id: string, kind: ScheduleKind, slotId: string, value: SlotInput) => data<{ id: string }>(await api.put(`${base(id)}/${kind}/${slotId}`, value)),
  deleteSlot: async (id: string, kind: ScheduleKind, slotId: string) => api.delete(`${base(id)}/${kind}/${slotId}`),
  settings: async (id: string) => data<PlannerSettings>(await api.get(`${base(id)}/settings`)),
  saveSettings: async (id: string, value: PlannerSettings) => data<PlannerSettings>(await api.put(`${base(id)}/settings`, value)),
  preview: async (id: string, weekStart: string) => data<WeeklyPreview>(await api.get(`${base(id)}/plans/preview`, { params: { week_start: weekStart } })),
  currentPlan: async (id: string, weekStart: string) => data<GeneratedPlan | null>(await api.get(`${base(id)}/plans/current`, { params: { week_start: weekStart } })),
  plans: async (id: string, limit = 20, offset = 0) => data<PlanSummary[]>(await api.get(`${base(id)}/plans`, { params: { limit, offset } })),
  plan: async (id: string) => data<GeneratedPlan>(await api.get(`/api/v1/study-plans/${id}`)),
  archivePlan: async (id: string) => api.post(`/api/v1/study-plans/${id}/archive`),
  generate: async (id: string, weekStart: string) => data<GeneratedPlan>(await api.post(`${base(id)}/plans/generate`, { week_start: weekStart })),
  regenerate: async (id: string, weekStart: string, generationKey: string) => data<GeneratedPlan>(await api.post(`${base(id)}/plans/regenerate`, { week_start: weekStart, generation_key: generationKey })),
  scanTimetable: async (id: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return data<TimetableScanResult>(
      await api.post(`${base(id)}/timetable/scan`, formData, {
        // Allow upload + Cloudinary (30s) + Gemini (up to 60s) + transport overhead.
        timeout: 120_000,
        headers: { "Content-Type": "multipart/form-data" },
      })
    );
  },
  applyTimetable: async (
    id: string,
    payload: {
      mode: "replace" | "merge";
      image_url?: string;
      public_id?: string;
      title?: string;
      class_name?: string;
      school_year?: string;
      slots: Array<{ weekday: number; start_time: string; end_time: string; subject_name: string; subject_id?: string | null }>;
    }
  ) => data<{ success: boolean; count: number; image_url?: string }>(
    await api.post(`${base(id)}/timetable/apply`, payload)
  ),
  timetableImage: async (id: string) => data<TimetableImageMeta | null>(
    await api.get(`${base(id)}/timetable/image`)
  ),
};
