import React from "react";
import { Card, Tag, Timeline } from "antd";
import { CheckCircleOutlined, ClockCircleOutlined, SyncOutlined } from "@ant-design/icons";
import { useMockStore } from "@/mock/store/mockStore";

/**
 * 4-Week Roadmap Timeline for Study Plan
 * Strictly < 200 lines.
 */
export const PlanTimelineView: React.FC = () => {
  const { plan } = useMockStore();

  const timelineItems = plan.weeks.map((week) => {
    let dot = <ClockCircleOutlined style={{ fontSize: 16, color: "#94a3b8" }} />;
    let tagColor = "default";
    let statusText = "Sắp diễn ra";

    if (week.status === "completed") {
      dot = <CheckCircleOutlined style={{ fontSize: 16, color: "#2dc653" }} />;
      tagColor = "success";
      statusText = "Đã hoàn thành";
    } else if (week.status === "in_progress") {
      dot = <SyncOutlined spin style={{ fontSize: 16, color: "#4361ee" }} />;
      tagColor = "processing";
      statusText = "Đang diễn ra";
    }

    return {
      dot,
      children: (
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontWeight: 700, fontSize: 14, color: "#1e293b" }}>{week.title}</span>
            <Tag color={tagColor}>{statusText}</Tag>
            <span style={{ fontSize: 12, color: "#64748b" }}>
              ({week.startDate} → {week.endDate} • {week.plannedHours} giờ)
            </span>
          </div>
          <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
            {week.focusTopics.map((topic, i) => (
              <Tag key={i} color="blue" style={{ borderRadius: 6, fontSize: 12 }}>
                📌 {topic}
              </Tag>
            ))}
          </div>
        </div>
      ),
    };
  });

  return (
    <Card
      title="🗺️ Lộ Trình Ôn Tập 4 Tuần Chi Tiết"
      style={{ borderRadius: 12, border: "1px solid #eef0f6" }}
    >
      <div style={{ padding: "12px 10px 0 10px" }}>
        <Timeline items={timelineItems} />
      </div>
    </Card>
  );
};
