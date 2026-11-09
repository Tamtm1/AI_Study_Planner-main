import { ConfigProvider, App as AntApp } from "antd";
import viVN from "antd/locale/vi_VN";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { queryClient } from "@/lib/queryClient";
import { getAntdTheme } from "@/lib/antd";
import { useThemeStore } from "@/features/theme/themeStore";
import { AppRouter } from "@/router";
import { useEffect, useRef } from "react";
import { authApi } from "@/features/auth/api/authApi";
import { useAuthStore } from "@/features/auth/store/authStore";
import { BootstrappingScreen } from "@/components/common/BootstrappingScreen";
import type { SessionEvent } from "@/lib/session";

function App() {
  const isDark = useThemeStore((state) => state.isDark);
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping);
  const started = useRef(false);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("studyplanner-session");
    channel.onmessage = (event: MessageEvent<SessionEvent>) => {
      if (event.data.type === "signed-out") {
        useAuthStore.getState().logout();
        queryClient.clear();
      } else if (
        event.data.type === "account-changed" &&
        useAuthStore.getState().user?.id !== event.data.userId
      ) {
        queryClient.clear();
        window.location.assign("/");
      }
    };
    return () => channel.close();
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const { setAccessToken, setUser, finishBootstrap, logout, sessionRevision } =
      useAuthStore.getState();

    const savedToken = localStorage.getItem("access_token");
    const savedRefreshToken = localStorage.getItem("refresh_token");

    // If no tokens exist in localStorage, complete bootstrap immediately
    if (!savedToken && !savedRefreshToken) {
      finishBootstrap();
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 5000);

    void (async () => {
      try {
        // Step 1: If access_token exists, try verifying with getMe()
        if (savedToken) {
          try {
            const user = await authApi.getMe();
            if (useAuthStore.getState().sessionRevision === sessionRevision) {
              setUser(user);
            }
            return;
          } catch {
            // Access token might be expired, proceed to refresh below
          }
        }

        // Step 2: Attempt refresh using refresh_token
        if (savedRefreshToken) {
          const tokens = await authApi.refresh({
            refresh_token: savedRefreshToken,
            signal: controller.signal,
          });
          if (useAuthStore.getState().sessionRevision !== sessionRevision) return;
          setAccessToken(tokens.access_token, tokens.refresh_token);
          const user = await authApi.getMe();
          if (useAuthStore.getState().sessionRevision === sessionRevision) {
            setUser(user);
          }
        } else {
          if (useAuthStore.getState().sessionRevision === sessionRevision) logout();
        }
      } catch {
        if (useAuthStore.getState().sessionRevision === sessionRevision) logout();
      } finally {
        clearTimeout(timeoutId);
        finishBootstrap();
      }
    })();

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider locale={viVN} theme={getAntdTheme(isDark)}>
        <AntApp>
          {isBootstrapping ? <BootstrappingScreen isDark={isDark} /> : <AppRouter />}
        </AntApp>
      </ConfigProvider>
      {import.meta.env.DEV && import.meta.env.VITE_ENABLE_QUERY_DEVTOOLS === "true" ? (
        <ReactQueryDevtools initialIsOpen={false} />
      ) : null}
    </QueryClientProvider>
  );
}

export default App;
