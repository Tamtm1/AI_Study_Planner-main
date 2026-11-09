import React from "react";
import { Card, Tag } from "antd";

/**
 * Calendar Color Legend Bar
 * Strictly < 200 lines.
 */
export const CalendarLegendBar: React.FC = () => {
  const legendItems = [
    { label: "Giờ học chính khóa THCS", color: "#64748b", bg: "#f1f5f9" },
    { label: "Lớp học thêm & Bồi dưỡng", color: "#0284c7", bg: "#e0f2fe" },
    { label: "Buổi tự học do AI sắp xếp", color: "#4361ee", bg: "#eef1fe" },
    { label: "Luyện tập ngắt quãng SM-2", color: "#7209b7", bg: "#f3e8ff" },
  ];

  return (
    <Card style={{ borderRadius: 12, border: "1px solid #eef0f6", marginBottom: 20 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div style={{ fontWeight: 600, fontSize: 13, color: "#1e293b" }}>
          📅 Chú thích lịch biểu tuần:
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {legendItems.map((item, i) => (
            <Tag
              key={i}
              style={{
                borderRadius: 6,
                padding: "3px 10px",
                border: `1px solid ${item.color}30`,
                background: item.bg,
                color: item.color,
                fontWeight: 600,
                fontSize: 12,
              }}
            >
              ● {item.label}
            </Tag>
          ))}
        </div>
      </div>
    </Card>
  );
};
