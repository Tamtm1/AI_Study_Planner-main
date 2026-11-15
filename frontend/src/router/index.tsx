import { Suspense, lazy } from "react";
import { Navigate, createBrowserRouter, RouterProvider } from "react-router-dom";
import { Spin } from "antd";
import { PrivateRoute } from "./PrivateRoute";
import { ROUTES } from "./routes";
import { MainLayout } from "@/components/layout/MainLayout";
import { useAuthStore } from "@/features/auth/store/authStore";

// ─── Lazy-loaded pages ────────────────────────────────────────
const LoginPage = lazy(() => import("@/pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("@/pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/auth/ResetPasswordPage"));
const HomePage = lazy(() => import("@/pages/HomePage"));
const ProfilePage = lazy(() => import("@/pages/ProfilePage"));

// Student Pages
const StudentDashboard = lazy(() => import("@/pages/student/DashboardPage"));
const StudentTasks = lazy(() => import("@/pages/student/TasksPage"));
const StudentLearning = lazy(() => import("@/pages/student/LearningPage"));
const StudentStudyPlan = lazy(() => import("@/pages/student/StudyPlanPage"));
const StudentCalendar = lazy(() => import("@/pages/student/CalendarPage"));
const StudentCurriculum = lazy(() => import("@/pages/student/CurriculumPage"));

// Parent Pages
const ParentDashboard = lazy(() => import("@/pages/parent/DashboardPage"));
const StudentSetupPage = lazy(() => import("@/pages/parent/StudentSetupPage"));
const ParentGoals = lazy(() => import("@/pages/parent/GoalsPage"));
const ParentTimetable = lazy(() => import("@/pages/parent/TimetablePage"));
const ParentMonitor = lazy(() => import("@/pages/parent/MonitorPage"));

const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));

const LoadingFallback = () => (
  <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
    <Spin size="large" />
  </div>
);

const RootRedirect = () => {
  const { isAuthenticated, isBootstrapping, user } = useAuthStore();
  if (isBootstrapping) return <LoadingFallback />;
  if (!isAuthenticated) return <HomePage />;
  if (user?.role === "parent") return <Navigate to={ROUTES.PARENT.DASHBOARD} replace />;
  return <Navigate to={ROUTES.STUDENT.DASHBOARD} replace />;
};

const router = createBrowserRouter([
  // Public routes
  { path: ROUTES.LOGIN, element: <Suspense fallback={<LoadingFallback />}><LoginPage /></Suspense> },
  { path: ROUTES.REGISTER, element: <Suspense fallback={<LoadingFallback />}><RegisterPage /></Suspense> },
  { path: "/forgot-password", element: <Suspense fallback={<LoadingFallback />}><ForgotPasswordPage /></Suspense> },
  { path: "/reset-password", element: <Suspense fallback={<LoadingFallback />}><ResetPasswordPage /></Suspense> },

  // Student routes wrapped in MainLayout
  {
    element: <PrivateRoute allowedRoles={["student"]} />,
    children: [
      { path: ROUTES.STUDENT.LEARN, element: <Suspense fallback={<LoadingFallback />}><StudentLearning /></Suspense> },
      {
        element: <MainLayout />,
        children: [
          { path: ROUTES.STUDENT.DASHBOARD, element: <Suspense fallback={<LoadingFallback />}><StudentDashboard /></Suspense> },
          { path: ROUTES.STUDENT.STUDY_PLAN, element: <Suspense fallback={<LoadingFallback />}><StudentStudyPlan /></Suspense> },
          { path: ROUTES.STUDENT.CALENDAR, element: <Suspense fallback={<LoadingFallback />}><StudentCalendar /></Suspense> },
          { path: ROUTES.STUDENT.TASKS, element: <Suspense fallback={<LoadingFallback />}><StudentTasks /></Suspense> },
          { path: ROUTES.STUDENT.CURRICULUM, element: <Suspense fallback={<LoadingFallback />}><StudentCurriculum /></Suspense> },
          { path: ROUTES.STUDENT.PROFILE, element: <Suspense fallback={<LoadingFallback />}><ProfilePage /></Suspense> },
        ],
      },
    ],
  },

  // Parent routes wrapped in MainLayout
  {
    element: <PrivateRoute allowedRoles={["parent"]} />,
    children: [
      {
        element: <MainLayout />,
        children: [
          { path: ROUTES.PARENT.DASHBOARD, element: <Suspense fallback={<LoadingFallback />}><ParentDashboard /></Suspense> },
          { path: ROUTES.PARENT.STUDENT_SETUP, element: <Suspense fallback={<LoadingFallback />}><StudentSetupPage /></Suspense> },
          { path: ROUTES.PARENT.GOALS, element: <Suspense fallback={<LoadingFallback />}><ParentGoals /></Suspense> },
          { path: ROUTES.PARENT.TIMETABLE, element: <Suspense fallback={<LoadingFallback />}><ParentTimetable /></Suspense> },
          { path: ROUTES.PARENT.MONITOR, element: <Suspense fallback={<LoadingFallback />}><ParentMonitor /></Suspense> },
          { path: ROUTES.PARENT.PROFILE, element: <Suspense fallback={<LoadingFallback />}><ProfilePage /></Suspense> },
        ],
      },
    ],
  },

  // Root page redirects signed-in users and welcomes everyone else
  { path: "/", element: <RootRedirect /> },
  { path: "*", element: <Suspense fallback={<LoadingFallback />}><NotFoundPage /></Suspense> },
]);

export const AppRouter = () => <RouterProvider router={router} />;
