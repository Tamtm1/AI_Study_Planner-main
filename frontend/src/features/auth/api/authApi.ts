/**
 * Auth API calls
 */
import api from "@/lib/axios";
import type { AuthUser, UserRole } from "@/types";
import { refreshSession, withSessionLock } from "@/lib/session";
import { readWithTransportRetry } from "@/lib/retryRead";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
  role: "student" | "parent";
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  refresh_token?: string;
}

interface ApiUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
}

export const authApi = {
  login: async (payload: LoginPayload): Promise<TokenResponse> => {
    const res = await withSessionLock(() => api.post("/api/v1/auth/login", payload));
    return res.data.data;
  },

  register: async (payload: RegisterPayload): Promise<TokenResponse> => {
    const res = await withSessionLock(() => api.post("/api/v1/auth/register", payload));
    return res.data.data;
  },

  getMe: async (): Promise<AuthUser> => {
    const res = await readWithTransportRetry(() => api.get<{ data: ApiUser }>("/api/v1/auth/me"));
    const user = res.data.data;
    return { id: user.id, email: user.email, fullName: user.full_name, role: user.role };
  },

  refresh: async (options?: { refresh_token?: string; timeout?: number; signal?: AbortSignal }): Promise<TokenResponse> => {
    const refreshToken = options?.refresh_token || localStorage.getItem("refresh_token") || undefined;
    const res = await refreshSession(() => api.post("/api/v1/auth/refresh", { refresh_token: refreshToken }, options));
    return res.data.data;
  },

  logout: async (): Promise<void> => {
    await withSessionLock(() => api.post("/api/v1/auth/logout", {}));
  },
  forgotPassword: async (email: string): Promise<void> => {
    await api.post("/api/v1/auth/forgot-password", { email });
  },
  resetPassword: async (token: string, new_password: string): Promise<void> => {
    await withSessionLock(() => api.post("/api/v1/auth/reset-password", { token, new_password }));
  },
  changePassword: async (current_password: string, new_password: string): Promise<void> => {
    await withSessionLock(() => api.post("/api/v1/auth/change-password", { current_password, new_password }));
  },
};
