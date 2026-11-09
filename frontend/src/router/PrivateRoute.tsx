import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/authStore";
import { useThemeStore } from "@/features/theme/themeStore";
import { BootstrappingScreen } from "@/components/common/BootstrappingScreen";
import type { UserRole } from "@/types";
import { ROUTES } from "./routes";

interface PrivateRouteProps {
  allowedRoles?: UserRole[];
}

/**
 * PrivateRoute — redirects to /login if not authenticated
 * Also enforces role-based access: redirects to appropriate dashboard if wrong role
 */
export const PrivateRoute = ({ allowedRoles }: PrivateRouteProps) => {
  const { isAuthenticated, isBootstrapping, user } = useAuthStore();
  const isDark = useThemeStore((state) => state.isDark);

  if (isBootstrapping) return <BootstrappingScreen isDark={isDark} />;

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Redirect to user's own dashboard
    if (user.role === "student") return <Navigate to={ROUTES.STUDENT.DASHBOARD} replace />;
    if (user.role === "parent") return <Navigate to={ROUTES.PARENT.DASHBOARD} replace />;
    return <Navigate to={ROUTES.ADMIN.USERS} replace />;
  }

  return <Outlet />;
};
