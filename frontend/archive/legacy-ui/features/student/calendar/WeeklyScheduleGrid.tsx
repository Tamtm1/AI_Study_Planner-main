import { Sm2RatingModal } from "@/components/feedback/Sm2RatingModal";
import { AddCustomTaskModal } from "@/features/student/studyPlan/AddCustomTaskModal";
import { useMockStore } from "@/mock/store/mockStore";
import type { DayOfWeek, StudyTask } from "@/types";
import { CheckCircleFilled, HolderOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Card, Col, Row, Tag, message } from "antd";
import { useState } from "react";

const WEEK_DAYS: { key: DayOfWeek; label: string; date: string }[] = [
  { key: "monday", label: "Thứ Hai", date: "21/09" },
  { key: "tuesday", label: "Thứ Ba", date: "22/09" },
  { key: "wednesday", label: "Thứ Tư", date: "23/09" },
  { key: "thursday", label: "Thứ Năm", date: "24/09" },
  { key: "friday", label: "Thứ Sáu", date: "25/09" },
  { key: "saturday", label: "Thứ Bảy", date: "26/09" },
  { key: "sunday", label: "Chủ Nhật", date: "27/09" },
];

export const WeeklyScheduleGrid = () => {
  const { tasks, completeTaskWithSm2, rescheduleTask } = useMockStore();
  const [selectedTask, setSelectedTask] = useState<StudyTask | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addDay, setAddDay] = useState<DayOfWeek | null>(null);
  const [dragOverDay, setDragOverDay] = useState<DayOfWeek | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData("text/plain", taskId);
    e.dataTransfer.effectAllowed = "move";
    setDraggingId(taskId);
  };

  const handleDrop = (e: React.DragEvent, targetDay: DayOfWeek) => {
    e.preventDefault();
    setDragOverDay(null);
    setDraggingId(null);
    const taskId = e.dataTransfer.getData("text/plain");
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (task && task.dayKey !== targetDay) {
      rescheduleTask(taskId, targetDay);
      const targetLabel = WEEK_DAYS.find((d) => d.key === targetDay)?.label || targetDay;
      message.success(`Đã kéo lịch "${task.title.slice(0, 20)}..." sang ${targetLabel}!`);
    }
  };

  return (
    <div style={{ overflowX: "auto", paddingBottom: 12 }}>
      <Row gutter={[12, 12]} style={{ minWidth: 1050 }}>
        {WEEK_DAYS.map((d) => {
          const dayTasks = tasks.filter((t) => (t.dayKey || "monday") === d.key);
          const isOver = dragOverDay === d.key;

          return (
            <Col flex="1" key={d.key}>
              <Card
                size="small"
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverDay !== d.key) setDragOverDay(d.key);
                }}
                onDragLeave={() => setDragOverDay(null)}
                onDrop={(e) => handleDrop(e, d.key)}
                title={
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{d.label}</div>
                      <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{d.date}</div>
                    </div>
                    <Button
                      type="text"
                      size="small"
                      icon={<PlusOutlined />}
                      onClick={() => setAddDay(d.key)}
                      style={{ color: "var(--color-primary)" }}
                    />
                  </div>
                }
                style={{
                  borderRadius: 12,
                  minHeight: 500,
                  border: isOver ? "2px dashed #2563EB" : "1px solid var(--border-color)",
                  backgroundColor: isOver ? "rgba(37, 99, 235, 0.05)" : "var(--bg-elevated)",
                  transition: "all 0.2s ease",
                }}
              >
                {d.key !== "sunday" && (
                  <div style={{ background: "rgba(100, 116, 139, 0.08)", borderLeft: "3px solid #64748b", borderRadius: 6, padding: "6px 8px", marginBottom: 8, fontSize: 11 }}>
                    <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>Trường Lê Quý Đôn</div>
                    <div style={{ color: "var(--text-secondary)" }}>07:15 - 11:30</div>
                  </div>
                )}

                {d.key === "tuesday" && (
                  <div style={{ background: "rgba(2, 132, 199, 0.08)", borderLeft: "3px solid #0284c7", borderRadius: 6, padding: "6px 8px", marginBottom: 8, fontSize: 11 }}>
                    <div style={{ fontWeight: 600, color: "#0284c7" }}>HSG Toán 8</div>
                    <div style={{ color: "var(--text-secondary)" }}>17:30 - 19:00</div>
                  </div>
                )}

                {d.key === "thursday" && (
                  <div style={{ background: "rgba(16, 185, 129, 0.08)", borderLeft: "3px solid #10B981", borderRadius: 6, padding: "6px 8px", marginBottom: 8, fontSize: 11 }}>
                    <div style={{ fontWeight: 600, color: "#10B981" }}>IELTS Junior</div>
                    <div style={{ color: "var(--text-secondary)" }}>17:45 - 19:15</div>
                  </div>
                )}

                <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", margin: "10px 0 6px 0" }}>
                  Tối (Kéo thả lịch):
                </div>

                {dayTasks.map((t) => {
                  const isDone = t.status === "completed";
                  const isSm2 = t.taskType === "review";
                  const isDraggingThis = draggingId === t.id;

                  return (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, t.id)}
                      onDragEnd={() => setDraggingId(null)}
                      onClick={() => {
                        setSelectedTask(t);
                        setModalOpen(true);
                      }}
                      style={{
                        background: isDone ? "rgba(16, 185, 129, 0.08)" : isSm2 ? "rgba(124, 58, 237, 0.08)" : "rgba(37, 99, 235, 0.08)",
                        borderLeft: `3px solid ${isDone ? "#10B981" : isSm2 ? "#7C3AED" : "#2563EB"}`,
                        borderRadius: 8,
                        padding: "8px 10px",
                        marginBottom: 8,
                        cursor: "grab",
                        opacity: isDraggingThis ? 0.4 : 1,
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 3 }}>
                        <span style={{ fontWeight: 600, fontSize: 11.5, color: "var(--text-primary)", textDecoration: isDone ? "line-through" : "none" }}>
                          {t.title.slice(0, 24)}...
                        </span>
                        <HolderOutlined style={{ color: "var(--text-secondary)", fontSize: 11 }} />
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 10 }}>
                        <span style={{ color: "var(--text-secondary)" }}>
                          {(t.scheduledStart ? t.scheduledStart.split("T")[1]?.slice(0, 5) || t.scheduledStart : "19:30")} ({t.estimatedMinutes}p)
                        </span>
                        {isDone ? <CheckCircleFilled style={{ color: "#10B981" }} /> : <Tag color="blue" style={{ fontSize: 9, margin: 0 }}>{t.subject}</Tag>}
                      </div>
                    </div>
                  );
                })}

                {dayTasks.length === 0 && (
                  <div style={{ textAlign: "center", padding: "16px 4px", color: "var(--text-secondary)", fontSize: 11, border: "1px dashed var(--border-color)", borderRadius: 6 }}>
                    Kéo bài học vào đây
                  </div>
                )}
              </Card>
            </Col>
          );
        })}
      </Row>

      <Sm2RatingModal
        task={selectedTask}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={completeTaskWithSm2}
      />

      {addDay && (
        <AddCustomTaskModal
          open={Boolean(addDay)}
          defaultDay={addDay}
          onClose={() => setAddDay(null)}
        />
      )}
    </div>
  );
};
