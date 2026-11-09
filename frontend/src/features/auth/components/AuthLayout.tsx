import type { ReactNode } from "react";
import { ConfigProvider } from "antd";
import { getAntdTheme } from "@/lib/antd";
import { useThemeStore } from "@/features/theme/themeStore";
import { AuthHeroSection } from "./AuthHeroSection";
import "./auth.css";

export function AuthLayout({ children }: { children: ReactNode }) {
  const isDark = useThemeStore((state) => state.isDark);

  return (
    <ConfigProvider theme={getAntdTheme(isDark)}>
      <main className="auth-page">
        <div className="auth-shell">
          <AuthHeroSection />
          <section className="auth-form-panel" aria-label="Tài khoản AI Study Planner">
            {children}
          </section>
        </div>
      </main>
    </ConfigProvider>
  );
}
