import { useEffect } from "react";
import { Button, Dropdown, Popconfirm, Tag } from "antd";
import { ArrowRightOutlined, CheckCircleOutlined, ClockCircleOutlined, EllipsisOutlined, PlayCircleOutlined } from "@ant-design/icons";
import type { StudyTask } from "@/types";
import { SubjectBadge, SubjectMark } from "@/components/ui/SubjectBadge";
import { StatusBadge } from "@/components/common/StatusBadge";
import { dateKeyInTimezone, formatDateKey, formatInTimezone } from "@/features/students/utils/week";
import { interactiveTask } from "../learningUtils";

interface Props {
  tasks: StudyTask[]; timezone: string; highlightedTaskId?: string; busy: boolean;
  onStartClick: (task: StudyTask) => void; onCompleteClick: (task: StudyTask) => void; onSkipClick: (task: StudyTask) => void; onOpenResult: (task: StudyTask) => void;
}
export function TaskAgenda({ tasks, timezone, highlightedTaskId, ...actions }: Props) {
  const days = [...new Set(tasks.map(task => dateKeyInTimezone(task.scheduledStart, timezone)))];
  useEffect(() => { if (highlightedTaskId) document.getElementById(`task-${highlightedTaskId}`)?.scrollIntoView({ block: "center", behavior: "instant" }); }, [highlightedTaskId]);
  return <div className="learning-agenda">{days.map(day => {
    const dayTasks = tasks.filter(task => dateKeyInTimezone(task.scheduledStart, timezone) === day);
    return <section key={day} className="agenda-day" aria-label={formatDateKey(day, { weekday: "long", day: "numeric", month: "numeric" })}>
      <header className="agenda-day-heading"><div className="agenda-day-date"><span>{formatDateKey(day, { day: "2-digit" })}</span><small>{formatDateKey(day, { month: "2-digit" })}</small></div><div><h2>{formatDateKey(day, { weekday: "long" })}</h2><p>{dayTasks.length} phiên · {dayTasks.reduce((total, task) => total + task.estimatedMinutes, 0)} phút dự kiến</p></div><span className="agenda-day-progress">{dayTasks.filter(task => task.status === "completed").length}/{dayTasks.length} hoàn thành</span></header>
      <div className="agenda-day-sessions">{dayTasks.map(task => <AgendaSession key={task.id} task={task} timezone={timezone} highlighted={task.id === highlightedTaskId} {...actions} />)}</div>
    </section>;
  })}</div>;
}
function AgendaSession({ task, timezone, busy, highlighted, onStartClick, onCompleteClick, onSkipClick, onOpenResult }: Omit<Props, "tasks" | "highlightedTaskId"> & { task: StudyTask; highlighted?: boolean }) {
  const interactive = interactiveTask(task), ready = ["pending", "in_progress", "missed"].includes(task.status);
  return <article id={`task-${task.id}`} className={`agenda-session ${highlighted ? "task-highlighted" : ""} ${task.status === "completed" ? "is-completed" : ""}`}>
    <div className="agenda-session-time"><strong>{formatInTimezone(task.scheduledStart, timezone, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}</strong><span>{task.estimatedMinutes} phút</span></div><SubjectMark name={task.subject} />
    <div className="agenda-session-copy"><div className="inline-meta"><SubjectBadge name={task.subject} />{task.taskType === "review" && <Tag color="purple">Ôn lại</Tag>}{interactive && <span className="agenda-interactive"><ReadLabel /> Bài học tương tác</span>}</div><h3>{task.title}</h3><p>{interactive ? task.status === "completed" ? "Bài làm đã được lưu. Xem lại kết quả và phần cần ôn." : "Khám phá kiến thức, tự luyện và kiểm tra cuối phiên." : "Phiên theo kế hoạch trước đây · ghi nhận bằng tự đánh giá."}</p>
      {task.studyDescription && !interactive && <details className="agenda-legacy-guidance"><summary>Xem hướng dẫn học</summary><p>{task.studyDescription}</p></details>}
    </div><div className="agenda-session-actions"><StatusBadge status={task.status} />{ready && <Button type="primary" disabled={busy} icon={<PlayCircleOutlined aria-hidden />} onClick={() => onStartClick(task)}>{task.status === "in_progress" ? "Tiếp tục học" : task.status === "missed" ? "Học bù" : "Bắt đầu"}</Button>}{!interactive && task.status === "in_progress" && <Button disabled={busy} icon={<CheckCircleOutlined aria-hidden />} onClick={() => onCompleteClick(task)}>Hoàn thành</Button>}{interactive && task.status === "completed" && <Button disabled={busy} icon={<ArrowRightOutlined aria-hidden />} onClick={() => onOpenResult(task)}>Xem kết quả</Button>}{ready && (interactive ? <Dropdown menu={{ items: [{ key: "skip", label: "Bỏ qua phiên này" }], onClick: () => onSkipClick(task) }} trigger={["click"]}><Button type="text" aria-label={`Tùy chọn phiên ${task.title}`} icon={<EllipsisOutlined />} disabled={busy} /></Dropdown> : <Popconfirm title="Bỏ qua phiên học này?" description="Phiên vẫn được giữ trong báo cáo; không tăng mức nắm vững." okText="Bỏ qua" cancelText="Tiếp tục học" onConfirm={() => onSkipClick(task)}><Button type="text" disabled={busy}>Bỏ qua</Button></Popconfirm>)}</div>
  </article>;
}
function ReadLabel() { return <CheckCircleOutlined aria-hidden />; }
export function NextSessionCard({ task, busy, onOpen }: { task: StudyTask; busy: boolean; onOpen: () => void }) {
  return <section className="next-learning-session"><div className="next-session-art" aria-hidden><PlayCircleOutlined /><span /><span /></div><div className="next-session-copy"><span className="learning-kicker">{task.status === "in_progress" ? "TIẾP TỤC TỪ CHỖ ĐÃ LƯU" : "BƯỚC NHỎ TIẾP THEO"}</span><h2>{task.title}</h2><p><SubjectBadge name={task.subject} /><span><ClockCircleOutlined /> {task.estimatedMinutes} phút</span></p><span className="next-session-description">{interactiveTask(task) ? "Một bài học, vài lần tự thử, một kết quả rõ ràng." : "Mở hướng dẫn và theo dõi phiên học của em."}</span></div><Button type="primary" size="large" disabled={busy} icon={<ArrowRightOutlined />} onClick={onOpen}>{task.status === "in_progress" ? "Tiếp tục phiên học" : "Mở bài học"}</Button></section>;
}
