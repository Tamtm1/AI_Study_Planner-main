import type { Goal } from "@/types";

/**
 * Mock Learning Goals — Middle school curriculum aligned
 * Strictly < 200 lines
 */
export const initialMockGoals: Goal[] = [
  {
    id: "goal-01",
    studentId: "std-001",
    title: "Đạt điểm 8.5+ Toán Giữa Kỳ I",
    description: "Nắm vững biến đổi hằng đẳng thức, phân thức đại số và tam giác đồng dạng",
    subject: "Toán học",
    priority: "critical",
    status: "active",
    targetDate: "2026-10-25",
    weeklyHoursTarget: 6,
    currentHours: 4.5,
    progressPercent: 75,
    createdDate: "2026-09-01",
  },
  {
    id: "goal-02",
    studentId: "std-001",
    title: "Chinh phục 200 từ vựng Tiếng Anh Unit 1-4",
    description: "Luyện lặp lại ngắt quãng SM-2 và hoàn thiện các chủ điểm ngữ pháp thì quá khứ",
    subject: "Tiếng Anh",
    priority: "high",
    status: "active",
    targetDate: "2026-10-30",
    weeklyHoursTarget: 4,
    currentHours: 3.5,
    progressPercent: 88,
    createdDate: "2026-09-05",
  },
  {
    id: "goal-03",
    studentId: "std-001",
    title: "Ôn tập Định luật bảo toàn khối lượng (KHTN 8)",
    description: "Giải thành thạo 20 bài tập phản ứng hóa học và phương trình phân tử",
    subject: "Khoa học Tự nhiên",
    priority: "medium",
    status: "active",
    targetDate: "2026-11-10",
    weeklyHoursTarget: 3,
    currentHours: 1.5,
    progressPercent: 50,
    createdDate: "2026-09-10",
  },
  {
    id: "goal-04",
    studentId: "std-001",
    title: "Luyện viết đoạn văn cảm nhận Ngữ văn 8",
    description: "Viết 3 bài văn phân tích nhân vật văn học hiện thực Việt Nam",
    subject: "Ngữ văn",
    priority: "medium",
    status: "completed",
    targetDate: "2026-09-18",
    weeklyHoursTarget: 3,
    currentHours: 3,
    progressPercent: 100,
    createdDate: "2026-09-01",
  },
];
