import { create } from "zustand";
import type { AuthUser } from "@/types";

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  sessionRevision: number;

  setAccessToken: (token: string, refreshToken?: string) => void;
  setUser: (user: AuthUser) => void;
  finishBootstrap: () => void;
  logout: () => void;
}

const getInitialAuth = () => {
  if (typeof window === "undefined") {
    return { user: null, accessToken: null, refreshToken: null, isAuthenticated: false };
  }
  try {
    const token = localStorage.getItem("access_token");
    const refreshToken = localStorage.getItem("refresh_token");
    const userStr = localStorage.getItem("auth_user");
    if (token && userStr) {
      const user = JSON.parse(userStr) as AuthUser;
      return { user, accessToken: token, refreshToken, isAuthenticated: true };
    }
  } catch (e) {
    console.error("Failed to restore auth from localStorage", e);
  }
  return { user: null, accessToken: null, refreshToken: null, isAuthenticated: false };
};

const initial = getInitialAuth();

export const useAuthStore = create<AuthState>((set) => ({
  user: initial.user,
  accessToken: initial.accessToken,
  refreshToken: initial.refreshToken,
  isAuthenticated: initial.isAuthenticated,
  isBootstrapping: !initial.isAuthenticated,
  sessionRevision: 0,

  setAccessToken: (accessToken: string, refreshToken?: string) => {
    localStorage.setItem("access_token", accessToken);
    if (refreshToken) {
      localStorage.setItem("refresh_token", refreshToken);
    }
    set({
      accessToken,
      ...(refreshToken ? { refreshToken } : {}),
      isAuthenticated: true,
    });
  },

  setUser: (user: AuthUser) => {
    localStorage.setItem("auth_user", JSON.stringify(user));
    set({ user, isAuthenticated: true });
  },

  finishBootstrap: () => set({ isBootstrapping: false }),

  logout: () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("auth_user");
    localStorage.removeItem("ai-study-auth-storage");
    set((state) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isBootstrapping: false,
      sessionRevision: state.sessionRevision + 1,
    }));
  },
}));
