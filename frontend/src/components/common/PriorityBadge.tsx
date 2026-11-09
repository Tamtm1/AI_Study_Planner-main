import React from "react";
import { Tag } from "antd";
import type { GoalPriority } from "@/types";

interface PriorityBadgeProps {
  priority: GoalPriority | number;
}

/**
 * Standardized Priority Badge Component
 * Strictly < 200 lines.
 */
export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority }) => {
  let label = "Bình thường";
  let color = "blue";

  if (priority === "critical" || priority === 5) {
    label = "Ưu tiên cao";
    color = "gold";
  } else if (priority === "high" || priority === 4) {
    label = "Cần tập trung";
    color = "cyan";
  } else if (priority === "medium" || priority === 3) {
    label = "Bình thường";
    color = "default";
  } else {
    label = "Thấp";
    color = "default";
  }

  return (
    <Tag color={color} style={{ fontWeight: 500, borderRadius: 6 }}>
      {label}
    </Tag>
  );
};
