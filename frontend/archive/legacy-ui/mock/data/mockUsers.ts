import type { AuthUser, StudentChild } from "@/types";

/**
 * Mock User Profiles — Middle school student & Parent
 * Strictly < 200 lines
 */
export const mockStudentUser: AuthUser = {
  id: "std-001",
  email: "minhkhoi.nguyen@dtu.edu.vn",
  fullName: "Nguyễn Minh Khôi",
  role: "student",
  grade: 8,
  schoolName: "THCS Lê Quý Đôn",
  learningStyle: "visual",
  dailyStudyHours: 2,
  avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=MinhKhoi",
};

export const mockParentUser: AuthUser = {
  id: "par-001",
  email: "hung.nguyenvan@gmail.com",
  fullName: "Nguyễn Văn Hùng",
  role: "parent",
  avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=HungNguyen",
};

export const mockChildrenList: StudentChild[] = [
  {
    id: "std-001",
    fullName: "Nguyễn Minh Khôi",
    grade: 8,
    schoolName: "THCS Lê Quý Đôn - Lớp 8A2",
    avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=MinhKhoi",
    completionRate: 88,
    streakDays: 12,
  },
  {
    id: "std-002",
    fullName: "Nguyễn Ngọc Mai",
    grade: 6,
    schoolName: "THCS Lê Quý Đôn - Lớp 6C1",
    avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=NgocMai",
    completionRate: 94,
    streakDays: 19,
  },
];
