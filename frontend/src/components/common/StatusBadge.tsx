import React from "react";
import { Tag } from "antd";
import type { GoalStatus, PlanStatus, TaskStatus } from "@/types";

interface StatusBadgeProps {
  status: TaskStatus | GoalStatus | PlanStatus;
}

const statusMap: Record<string, { label: string; color: string }> = {
  pending: { label: "Chờ thực hiện", color: "default" },
  in_progress: { label: "Đang học", color: "processing" },
  completed: { label: "Hoàn thành", color: "success" },
  missed: { label: "Bỏ lỡ", color: "error" },
  skipped: { label: "Bỏ qua", color: "warning" },
  rescheduled: { label: "Đã thay lịch", color: "default" },
  active: { label: "Đang diễn ra", color: "processing" },
  draft: { label: "Bản nháp", color: "default" },
  archived: { label: "Đã lưu trữ", color: "default" },
  paused: { label: "Tạm dừng", color: "warning" },
  cancelled: { label: "Đã hủy", color: "error" },
};

/**
 * Standardized Status Badge Tag
 * Strictly < 200 lines.
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const info = statusMap[status] || { label: status, color: "default" };

  return (
    <Tag color={info.color} style={{ fontWeight: 600, padding: "2px 8px", borderRadius: 6 }}>
      {info.label}
    </Tag>
  );
};
