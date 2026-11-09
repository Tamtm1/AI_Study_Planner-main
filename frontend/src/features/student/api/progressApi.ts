import api from "@/lib/axios";

export interface TopicProgress {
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

export interface SubjectProgress {
  subject_id: string;
  subject_name: string;
  total_topics: number;
  studied_topics: number;
  average_mastery: number | null;
  review_due_topics: number;
}

const unwrap = <T>(response: { data: { data: T } }): T => response.data.data;

export const progressApi = {
  topics: async (studentId: string) => unwrap<TopicProgress[]>(await api.get(`/api/v1/students/${studentId}/progress/topics`)),
  subjects: async (studentId: string) => unwrap<SubjectProgress[]>(await api.get(`/api/v1/students/${studentId}/progress/subjects`)),
};
