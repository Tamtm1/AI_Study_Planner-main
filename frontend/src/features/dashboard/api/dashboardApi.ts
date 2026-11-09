import api from "@/lib/axios";

export interface DashboardStudent {
  id: string;
  full_name: string;
  grade: number | null;
  timezone: string;
  school_name: string | null;
  has_login: boolean;
  created_at: string;
}

export interface DashboardWeek {
  total_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  pending_tasks: number;
  missed_tasks: number;
  skipped_tasks: number;
  planned_minutes: number;
  actual_minutes: number;
  completion_rate: number;
}

export interface DashboardDay {
  date: string;
  total_tasks: number;
  completed_tasks: number;
  skipped_tasks: number;
  planned_minutes: number;
  actual_minutes: number;
}

export interface DashboardTask {
  id: string;
  plan_id: string;
  title: string;
  task_type: "study" | "review" | "homework" | "practice" | "exam_prep";
  status: "pending" | "in_progress" | "completed" | "missed" | "skipped" | "rescheduled";
  scheduled_start: string;
  scheduled_end: string;
  estimated_minutes: number;
  actual_minutes: number | null;
  priority: number;
  subject_id: string | null;
  subject_name: string | null;
  curriculum_topic_id: string | null;
  topic_title: string | null;
  learning_unit_title?: string | null;
  learning_objective: string | null;
  reason_code: string | null;
  method: string;
  description: string;
  ai_reason: string | null;
  ai_status: "generated" | "fallback";
  completed_at: string | null;
  learning_unit_version_id?: string | null;
  completion_policy?: string;
}

export interface DashboardSubject {
  subject_id: string;
  subject_name: string;
  total_topics: number;
  studied_topics: number;
  average_mastery: number | null;
  review_due_topics: number;
}

export interface DashboardTopic {
  topic_id: string;
  subject_id: string;
  subject_name: string;
  title: string;
  learning_objective: string;
  order_index: number;
  mastery: number | null;
  sessions_count: number;
  last_studied_at: string | null;
  next_review_at: string | null;
  review_due: boolean;
  algorithm_version?: string;
  mastery_status?: string;
  evidence_count?: number;
}

export interface DashboardRecentActivity {
  id: string;
  title: string;
  subject_name: string | null;
  actual_minutes: number | null;
  estimated_minutes: number;
  completed_at: string | null;
  difficulty_rating: number | null;
  confidence_rating: number | null;
  feedback_note: string | null;
}

export interface StudentDashboard {
  student: DashboardStudent;
  timezone: string;
  today: string;
  week_start: string;
  week_end: string;
  week: DashboardWeek;
  daily: DashboardDay[];
  today_tasks: DashboardTask[];
  subjects: DashboardSubject[];
  review_due_topics: DashboardTopic[];
  recent_activity: DashboardRecentActivity[];
  upcoming_tasks: DashboardTask[];
}

const unwrap = <T>(response: { data: { data: T } }): T => response.data.data;

export const dashboardApi = {
  student: async (id: string, weekStart?: string) => unwrap<StudentDashboard>(await api.get(`/api/v1/students/${id}/dashboard`, { params: { week_start: weekStart } })),
  parent: async () => unwrap<{ students: StudentDashboard[] }>(await api.get("/api/v1/parents/dashboard")),
};
