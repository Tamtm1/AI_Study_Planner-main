import api from "@/lib/axios";

export interface StudentProfile {
  id: string;
  full_name: string;
  grade: number | null;
  timezone: string;
  school_name: string | null;
  has_login: boolean;
  created_at: string;
}

export interface StudentInput {
  full_name: string;
  grade: number;
  timezone: string;
  school_name?: string | null;
}

export const studentsApi = {
  list: async (): Promise<StudentProfile[]> => {
    const response = await api.get("/api/v1/students");
    return response.data.data;
  },
  me: async (): Promise<StudentProfile> => {
    const response = await api.get("/api/v1/students/me");
    return response.data.data;
  },
  create: async (payload: StudentInput): Promise<StudentProfile> => {
    const response = await api.post("/api/v1/students", payload);
    return response.data.data;
  },
  update: async (id: string, payload: StudentInput): Promise<StudentProfile> => {
    const response = await api.patch(`/api/v1/students/${id}`, payload);
    return response.data.data;
  },
  provisionAccount: async (id: string, payload: { email: string; password: string }): Promise<void> => {
    await api.post(`/api/v1/students/${id}/account`, payload);
  },
  account: async (id: string): Promise<{ email: string }> => {
    const response = await api.get(`/api/v1/students/${id}/account`);
    return response.data.data;
  },
  resetPassword: async (id: string, password: string): Promise<void> => {
    await api.post(`/api/v1/students/${id}/account/reset-password`, { password });
  },
  archive: async (id: string): Promise<void> => {
    await api.delete(`/api/v1/students/${id}`);
  },
};
