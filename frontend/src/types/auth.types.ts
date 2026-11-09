/**
 * Auth & User Types
 * Strictly modular & < 200 lines
 */
export type UserRole = "student" | "parent" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  grade?: number; // 6-9 for student
  schoolName?: string;
  learningStyle?: "visual" | "auditory" | "kinesthetic";
  dailyStudyHours?: number;
}

export interface StudentChild {
  id: string;
  fullName: string;
  grade: number;
  schoolName: string;
  avatarUrl: string;
  completionRate: number;
  streakDays: number;
}
