/**
 * Timetable & School Schedule Types
 * Strictly modular & < 200 lines
 */
export type DayOfWeek = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

export interface TimetableSlot {
  id: string;
  dayOfWeek: DayOfWeek;
  period: number; // 1-5
  startTime: string; // "07:15"
  endTime: string;   // "08:00"
  subject: string;
  teacher?: string;
  room?: string;
}

export interface ExtraClass {
  id: string;
  title: string;
  subject: string;
  dayOfWeek: DayOfWeek;
  startTime: string; // "17:30"
  endTime: string;   // "19:00"
  location: string;
  teacherName: string;
  color: string;
}
