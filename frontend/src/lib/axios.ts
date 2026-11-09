/**
 * Axios Instance — configured with base URL, JWT interceptor, error handling
 */
import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "@/features/auth/store/authStore";
import { queryClient } from "@/lib/queryClient";
import { refreshSession } from "@/lib/session";

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:8000" : window.location.origin),
  timeout: 30000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken || localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise: Promise<string> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const request = error.config as RetryConfig | undefined;
    const path = request?.url ?? "";
    const isAuthCommand = [
      "/auth/login",
      "/auth/register",
      "/auth/refresh",
      "/auth/logout",
      "/auth/forgot-password",
      "/auth/reset-password",
      "/auth/change-password",
    ].some((value) => path.endsWith(value));
    if (error.response?.status !== 401 || !request || request._retry || isAuthCommand) {
      return Promise.reject(error);
    }
    request._retry = true;
    const sessionRevision = useAuthStore.getState().sessionRevision;
    try {
      if (!refreshPromise) {
        const refreshToken = localStorage.getItem("refresh_token") || undefined;
        refreshPromise = refreshSession(() => api.post("/api/v1/auth/refresh", { refresh_token: refreshToken }))
          .then((response) => {
            const data = response.data.data;
            if (data.refresh_token) {
              localStorage.setItem("refresh_token", data.refresh_token);
            }
            return data.access_token as string;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }
      const token = await refreshPromise;
      if (useAuthStore.getState().sessionRevision !== sessionRevision) return Promise.reject(error);
      useAuthStore.getState().setAccessToken(token);
      request.headers.Authorization = `Bearer ${token}`;
      return api(request);
    } catch {
      if (useAuthStore.getState().sessionRevision !== sessionRevision) return Promise.reject(error);
      useAuthStore.getState().logout();
      queryClient.clear();
      if (window.location.pathname !== "/login") window.location.assign("/login");
      return Promise.reject(error);
    }
  },
);

export default api;
