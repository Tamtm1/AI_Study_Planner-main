import type { ExtraClass, TimetableSlot } from "@/types";

/**
 * Mock Timetable & Extra Classes — THCS Le Quy Don schedule
 * Strictly < 200 lines
 */
export const initialMockSchoolSchedule: TimetableSlot[] = [
  // Monday
  { id: "s-mon-1", dayOfWeek: "monday", period: 1, startTime: "07:15", endTime: "08:00", subject: "Chào cờ" },
  { id: "s-mon-2", dayOfWeek: "monday", period: 2, startTime: "08:05", endTime: "08:50", subject: "Toán học (Đại số)" },
  { id: "s-mon-3", dayOfWeek: "monday", period: 3, startTime: "09:05", endTime: "09:50", subject: "Ngữ văn" },
  { id: "s-mon-4", dayOfWeek: "monday", period: 4, startTime: "09:55", endTime: "10:40", subject: "Tiếng Anh" },
  { id: "s-mon-5", dayOfWeek: "monday", period: 5, startTime: "10:45", endTime: "11:30", subject: "Tin học" },

  // Tuesday
  { id: "s-tue-1", dayOfWeek: "tuesday", period: 1, startTime: "07:15", endTime: "08:00", subject: "KHTN (Vật lý)" },
  { id: "s-tue-2", dayOfWeek: "tuesday", period: 2, startTime: "08:05", endTime: "08:50", subject: "KHTN (Hóa học)" },
  { id: "s-tue-3", dayOfWeek: "tuesday", period: 3, startTime: "09:05", endTime: "09:50", subject: "Toán học (Hình học)" },
  { id: "s-tue-4", dayOfWeek: "tuesday", period: 4, startTime: "09:55", endTime: "10:40", subject: "Lịch sử & Địa lý" },
  { id: "s-tue-5", dayOfWeek: "tuesday", period: 5, startTime: "10:45", endTime: "11:30", subject: "Giáo dục công dân" },

  // Wednesday
  { id: "s-wed-1", dayOfWeek: "wednesday", period: 1, startTime: "07:15", endTime: "08:00", subject: "Toán học (Đại số)" },
  { id: "s-wed-2", dayOfWeek: "wednesday", period: 2, startTime: "08:05", endTime: "08:50", subject: "Ngữ văn" },
  { id: "s-wed-3", dayOfWeek: "wednesday", period: 3, startTime: "09:05", endTime: "09:50", subject: "Tiếng Anh" },
  { id: "s-wed-4", dayOfWeek: "wednesday", period: 4, startTime: "09:55", endTime: "10:40", subject: "Công nghệ" },
  { id: "s-wed-5", dayOfWeek: "wednesday", period: 5, startTime: "10:45", endTime: "11:30", subject: "Âm nhạc & Mỹ thuật" },

  // Thursday
  { id: "s-thu-1", dayOfWeek: "thursday", period: 1, startTime: "07:15", endTime: "08:00", subject: "KHTN (Sinh học)" },
  { id: "s-thu-2", dayOfWeek: "thursday", period: 2, startTime: "08:05", endTime: "08:50", subject: "Toán học (Hình học)" },
  { id: "s-thu-3", dayOfWeek: "thursday", period: 3, startTime: "09:05", endTime: "09:50", subject: "Ngữ văn" },
  { id: "s-thu-4", dayOfWeek: "thursday", period: 4, startTime: "09:55", endTime: "10:40", subject: "Tiếng Anh" },
  { id: "s-thu-5", dayOfWeek: "thursday", period: 5, startTime: "10:45", endTime: "11:30", subject: "Giáo dục thể chất" },

  // Friday
  { id: "s-fri-1", dayOfWeek: "friday", period: 1, startTime: "07:15", endTime: "08:00", subject: "Toán học" },
  { id: "s-fri-2", dayOfWeek: "friday", period: 2, startTime: "08:05", endTime: "08:50", subject: "KHTN" },
  { id: "s-fri-3", dayOfWeek: "friday", period: 3, startTime: "09:05", endTime: "09:50", subject: "Lịch sử & Địa lý" },
  { id: "s-fri-4", dayOfWeek: "friday", period: 4, startTime: "09:55", endTime: "10:40", subject: "Sinh hoạt lớp" },
];

export const initialMockExtraClasses: ExtraClass[] = [
  {
    id: "extra-01",
    title: "Luyện thi Học sinh Giỏi Toán 8",
    subject: "Toán học",
    dayOfWeek: "tuesday",
    startTime: "17:30",
    endTime: "19:00",
    location: "Trung tâm Bồi dưỡng Văn hóa ĐHSP",
    teacherName: "Thầy Trần Minh Đức",
    color: "#4361ee",
  },
  {
    id: "extra-02",
    title: "Tiếng Anh Giao tiếp & IELTS Junior",
    subject: "Tiếng Anh",
    dayOfWeek: "thursday",
    startTime: "17:45",
    endTime: "19:15",
    location: "Học viện Anh ngữ Apollo",
    teacherName: "Cô Sarah Johnson",
    color: "#2dc653",
  },
  {
    id: "extra-03",
    title: "CLB Bơi lội & Thể chất thanh thiếu niên",
    subject: "Thể chất",
    dayOfWeek: "saturday",
    startTime: "08:00",
    endTime: "09:30",
    location: "Cung Thể thao Tiên Sơn",
    teacherName: "HLV Phan Quốc Dũng",
    color: "#4cc9f0",
  },
];
