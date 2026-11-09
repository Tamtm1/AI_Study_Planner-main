/**
 * Mock Analytics & Recharts Data
 * Strictly < 200 lines
 */
export interface DailyStudyStat {
  day: string;
  actualHours: number;
  targetHours: number;
}

export interface SubjectDistributionStat {
  name: string;
  hours: number;
  percentage: number;
  color: string;
}

export interface WeeklyTrendStat {
  week: string;
  completionRate: number;
  averageScore: number;
}

export const mockDailyStudyData: DailyStudyStat[] = [
  { day: "Thứ 2", actualHours: 2.2, targetHours: 2.0 },
  { day: "Thứ 3", actualHours: 1.8, targetHours: 2.0 },
  { day: "Thứ 4", actualHours: 2.5, targetHours: 2.0 },
  { day: "Thứ 5", actualHours: 2.0, targetHours: 2.0 },
  { day: "Thứ 6", actualHours: 2.8, targetHours: 2.5 },
  { day: "Thứ 7", actualHours: 3.2, targetHours: 3.0 },
  { day: "Chủ nhật", actualHours: 1.5, targetHours: 2.0 },
];

export const mockSubjectDistributionData: SubjectDistributionStat[] = [
  { name: "Toán học", hours: 6.5, percentage: 41, color: "#4361ee" },
  { name: "Tiếng Anh", hours: 4.2, percentage: 26, color: "#2dc653" },
  { name: "Khoa học Tự nhiên", hours: 3.0, percentage: 19, color: "#f7b731" },
  { name: "Ngữ văn", hours: 2.3, percentage: 14, color: "#f72585" },
];

export const mockWeeklyTrendData: WeeklyTrendStat[] = [
  { week: "Tuần 34", completionRate: 78, averageScore: 7.6 },
  { week: "Tuần 35", completionRate: 82, averageScore: 8.0 },
  { week: "Tuần 36", completionRate: 85, averageScore: 8.2 },
  { week: "Tuần 37", completionRate: 91, averageScore: 8.6 },
];

export const mockAiInsightSummary = {
  overallHealth: "Tốt (88/100)",
  learningRhythm: "Đều đặn, tập trung cao nhất vào các buổi tối T2-T4-T6",
  warningAlert: "Môn Ngữ văn đang dành ít hơn 15% thời gian so với kế hoạch đề ra.",
  recommendation:
    "AI khuyến nghị bổ sung 1 buổi ôn tập 45 phút môn Ngữ văn vào chiều Thứ Bảy để cân bằng kiến thức trước kỳ thi giữa kỳ.",
};
