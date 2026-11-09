import { create } from "zustand";

type ThemeMode = "light" | "dark";

interface ThemeState {
  theme: ThemeMode;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
}

const getInitialTheme = (): ThemeMode => {
  if (typeof window === "undefined") return "light";
  const saved = localStorage.getItem("app_theme") as ThemeMode | null;
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const applyDocumentTheme = (theme: ThemeMode) => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
};

// Apply on initial script load
const initialTheme = getInitialTheme();
applyDocumentTheme(initialTheme);

export const useThemeStore = create<ThemeState>((set) => ({
  theme: initialTheme,
  isDark: initialTheme === "dark",

  toggleTheme: () =>
    set((state) => {
      const nextTheme = state.theme === "light" ? "dark" : "light";
      localStorage.setItem("app_theme", nextTheme);
      applyDocumentTheme(nextTheme);
      return { theme: nextTheme, isDark: nextTheme === "dark" };
    }),

  setTheme: (theme: ThemeMode) => {
    localStorage.setItem("app_theme", theme);
    applyDocumentTheme(theme);
    set({ theme, isDark: theme === "dark" });
  },
}));
