import React, { useState } from "react";
import { Card, Checkbox, List, Tag } from "antd";
import { ClockCircleOutlined, PlayCircleOutlined } from "@ant-design/icons";
import type { StudyTask } from "@/types";
import { useMockStore } from "@/mock/store/mockStore";
import { StatusBadge } from "@/components/common/StatusBadge";
import { PriorityBadge } from "@/components/common/PriorityBadge";
import { AppButton } from "@/components/common/AppButton";
import { Sm2RatingModal } from "@/components/feedback/Sm2RatingModal";

/**
 * Today Study Focus Tasks List with Interactive SM-2 Trigger
 * Strictly < 200 lines.
 */
export const TodayTasksList: React.FC = () => {
  const { tasks, completeTaskWithSm2 } = useMockStore();
  const [selectedTask, setSelectedTask] = useState<StudyTask | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);

  // Take first 4 tasks for today's focus
  const todayTasks = tasks.slice(0, 4);

  const handleOpenSm2 = (task: StudyTask) => {
    setSelectedTask(task);
    setModalOpen(true);
  };

  return (
    <Card
      title="🎯 Bài Học Trọng Tâm Hôm Nay"
      extra={<span style={{ fontSize: 12, color: "#64748b" }}>{todayTasks.filter((t) => t.status === "completed").length}/{todayTasks.length} hoàn tất</span>}
      style={{ borderRadius: 12, border: "1px solid #eef0f6", marginBottom: 24 }}
    >
      <List
        dataSource={todayTasks}
        renderItem={(item) => {
          const isCompleted = item.status === "completed";

          return (
            <List.Item
              style={{
                padding: "12px 14px",
                borderRadius: 8,
                marginBottom: 8,
                background: isCompleted ? "#f8fafc" : "#ffffff",
                border: "1px solid #f1f5f9",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1 }}>
                <Checkbox
                  checked={isCompleted}
                  onChange={() => !isCompleted && handleOpenSm2(item)}
                />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: 14,
                      color: isCompleted ? "#94a3b8" : "#1e293b",
                      textDecoration: isCompleted ? "line-through" : "none",
                    }}
                  >
                    {item.title}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
                    <Tag color="#4361ee" style={{ borderRadius: 4, margin: 0, fontSize: 11 }}>
                      {item.subject}
                    </Tag>
                    <span style={{ fontSize: 12, color: "#64748b" }}>
                      <ClockCircleOutlined style={{ marginRight: 4 }} />
                      {item.estimatedMinutes} phút
                    </span>
                    <PriorityBadge priority={item.priority} />
                    <StatusBadge status={item.status} />
                  </div>
                </div>
              </div>

              <div>
                {!isCompleted ? (
                  <AppButton
                    size="small"
                    variant="primary"
                    icon={<PlayCircleOutlined />}
                    onClick={() => handleOpenSm2(item)}
                  >
                    Làm xong
                  </AppButton>
                ) : (
                  <span style={{ fontSize: 12, color: "#2dc653", fontWeight: 600 }}>✓ Đã đánh giá</span>
                )}
              </div>
            </List.Item>
          );
        }}
      />

      <Sm2RatingModal
        task={selectedTask}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={completeTaskWithSm2}
      />
    </Card>
  );
};
