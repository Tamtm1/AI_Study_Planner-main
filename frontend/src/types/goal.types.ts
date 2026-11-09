/**
 * Learning Goal Types
 * Strictly modular & < 200 lines
 */
export type GoalPriority = "low" | "medium" | "high" | "critical";
export type GoalStatus = "active" | "completed" | "paused" | "cancelled";

export interface Goal {
  id: string;
  studentId: string;
  title: string;
  description?: string;
  subject: string;
  priority: GoalPriority;
  status: GoalStatus;
  targetDate: string;
  weeklyHoursTarget: number;
  currentHours: number;
  progressPercent: number;
  createdDate: string;
}

export interface CreateGoalPayload {
  title: string;
  description?: string;
  subject: string;
  priority: GoalPriority;
  targetDate: string;
  weeklyHoursTarget: number;
}
