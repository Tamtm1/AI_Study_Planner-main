import { Button, Popconfirm } from "antd";
import { CheckCircleOutlined, ClockCircleOutlined, PlayCircleOutlined, ThunderboltOutlined } from "@ant-design/icons";
import { displayTaskReason, methodLabels } from "@/lib/studyMethods";
import { formatInTimezone } from "@/features/students/utils/week";
import type { StudyTask } from "@/types";
import { interactiveTask } from "@/features/learning/learningUtils";

export interface TaskActionsProps {
  task: StudyTask; busy?: boolean;
  onCompleteClick: (task: StudyTask) => void; onStartClick: (task: StudyTask) => void; onSkipClick: (task: StudyTask) => void;
}
export function TaskActions({ task, busy, onCompleteClick, onStartClick, onSkipClick }: TaskActionsProps) {
  if (task.status === "completed") return <span style={{ color: "var(--primary)", fontSize: 12 }}><CheckCircleOutlined /> Đã xong</span>;
  if (!["pending", "in_progress", "missed"].includes(task.status)) return null;
  const label = task.status === "missed" ? "Học bù" : task.status === "pending" ? "Bắt đầu" : interactiveTask(task) ? "Tiếp tục học" : "Hoàn thành";
  return <div className="task-actions"><Button size="small" type="primary" aria-label={label} disabled={busy} icon={task.status !== "in_progress" ? <PlayCircleOutlined aria-hidden /> : <CheckCircleOutlined aria-hidden />} onClick={() => task.status !== "in_progress" ? onStartClick(task) : onCompleteClick(task)}>{label}</Button>
    <Popconfirm title="Bỏ qua phiên học này?" description="Phiên này sẽ không được tính vào tiến độ học." okText="Bỏ qua" cancelText="Tiếp tục học" onConfirm={() => onSkipClick(task)} disabled={busy}><Button size="small" type="text" disabled={busy}>Bỏ qua</Button></Popconfirm>
  </div>;
}
export function TaskTime({ task, timezone }: { task: StudyTask; timezone: string }) {
  const time = (value: string) => formatInTimezone(value, timezone, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return <span className="task-table-time"><ClockCircleOutlined /> {formatInTimezone(task.scheduledStart, timezone, { weekday: "short", day: "2-digit", month: "2-digit" })} · {time(task.scheduledStart)}–{time(task.scheduledEnd)}</span>;
}
export function TaskGuidance({ task }: { task: StudyTask }) {
  if (!task.studyDescription && !task.aiReason) return null;
  return <details className="session-guidance" style={{ marginTop: 4, padding: "8px 10px", width: "100%" }}><summary><span className="method-tag"><ThunderboltOutlined /> {task.aiStatus === "generated" ? "Gợi ý AI" : "Gợi ý hệ thống"}</span><span style={{ marginLeft: 5, fontSize: 11 }}>{methodLabels[task.studyMethod ?? ""] ?? "Cách học"}</span></summary><p>{task.studyDescription}</p>{task.aiReason && <p>{displayTaskReason(task.aiReason)}</p>}</details>;
}
