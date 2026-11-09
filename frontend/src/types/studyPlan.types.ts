/**
 * Study Plan Domain Types
 * Strictly modular & < 200 lines
 */
export type PlanStatus = "draft" | "active" | "completed" | "archived";

export interface StudyPlanSubjectSummary {
  subject: string;
  totalHours: number;
  completedHours: number;
  taskCount: number;
  color: string;
}

export interface StudyPlanWeek {
  weekNumber: number;
  title: string;
  startDate: string;
  endDate: string;
  focusTopics: string[];
  plannedHours: number;
  status: "upcoming" | "in_progress" | "completed";
}

export interface StudyPlan {
  id: string;
  studentId: string;
  title: string;
  status: PlanStatus;
  startDate: string;
  endDate: string;
  aiGenerated: boolean;
  generationNotes: string;
  targetGoalTitle: string;
  totalPlannedHours: number;
  completedHours: number;
  subjects: StudyPlanSubjectSummary[];
  weeks: StudyPlanWeek[];
}
