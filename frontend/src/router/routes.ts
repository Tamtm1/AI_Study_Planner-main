/**
 * Route constants — single source of truth for all paths
 */
export const ROUTES = {
  // Public
  LOGIN: "/login",
  REGISTER: "/register",

  // Student
  STUDENT: {
    DASHBOARD: "/student/dashboard",
    STUDY_PLAN: "/student/study-plan",
    CALENDAR: "/student/calendar",
    TASKS: "/student/tasks",
    LEARN: "/student/tasks/:taskId/learn",
    CURRICULUM: "/student/curriculum",
    PROFILE: "/student/profile",
  },

  // Parent
  PARENT: {
    DASHBOARD: "/parent/dashboard",
    PROFILE: "/parent/profile",
    STUDENT_SETUP: "/parent/students/:studentId/setup",
    TIMETABLE: "/parent/timetable",
    GOALS: "/parent/goals",
    MONITOR: "/parent/monitor",
    EXTRA_CLASSES: "/parent/extra-classes",
  },

  // Admin
  ADMIN: {
    USERS: "/admin/users",
    CURRICULUM: "/admin/curriculum",
    SETTINGS: "/admin/settings",
  },
} as const;
