import React from "react";
import { Card, List, Rate, Tag } from "antd";
import { CheckCircleFilled, ClockCircleOutlined } from "@ant-design/icons";
import { useMockStore } from "@/mock/store/mockStore";

/**
 * Child Recent Study Activity Feed for Parents
 * Strictly < 200 lines.
 */
export const ChildActivityFeed: React.FC = () => {
  const { tasks } = useMockStore();
  const completedTasks = tasks.filter((t) => t.status === "completed").slice(0, 5);

  return (
    <Card
      title="📋 Nhật Ký Học Tập Vừa Hoàn Thành"
      style={{ borderRadius: 12, border: "1px solid #eef0f6", marginBottom: 24 }}
    >
      <List
        dataSource={completedTasks}
        renderItem={(task) => (
          <List.Item style={{ padding: "12px 10px", borderBottom: "1px solid #f1f5f9" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12, width: "100%" }}>
              <CheckCircleFilled style={{ color: "#2dc653", fontSize: 18, marginTop: 2 }} />
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 600, fontSize: 14, color: "#1e293b" }}>
                    {task.title}
                  </span>
                  <Tag color="blue" style={{ fontSize: 11 }}>{task.subject}</Tag>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 4, fontSize: 12, color: "#64748b" }}>
                  <span>
                    <ClockCircleOutlined style={{ marginRight: 4 }} />
                    Thời gian: {task.actualMinutes || task.estimatedMinutes} phút
                  </span>
                  {task.difficultyRating && (
                    <span>
                      Độ hiểu bài: <Rate disabled defaultValue={task.difficultyRating} style={{ fontSize: 11 }} />
                    </span>
                  )}
                </div>
                {task.feedbackNote && (
                  <div style={{ marginTop: 4, fontSize: 12, color: "#475569", background: "#f8fafc", padding: "4px 8px", borderRadius: 6 }}>
                    💬 <em>"{task.feedbackNote}"</em>
                  </div>
                )}
              </div>
            </div>
          </List.Item>
        )}
      />
    </Card>
  );
};
