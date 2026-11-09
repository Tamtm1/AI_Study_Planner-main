import type { ReactNode } from "react";
import { ClockCircleOutlined, ThunderboltOutlined } from "@ant-design/icons";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SubjectMark, SubjectBadge } from "./SubjectBadge";
import { formatInTimezone } from "@/features/students/utils/week";
import type { TaskStatus } from "@/types";
import { displayTaskReason, methodLabels } from "@/lib/studyMethods";

export interface SessionView {
  id: string; subject: string; title: string; start: string; end: string; minutes: number;
  status: TaskStatus; method?: string; description?: string; aiReason?: string | null; aiStatus?: string;
}
export function SessionCard({ task, timezone, action, showDate = false }: { task: SessionView; timezone: string; action?: ReactNode; showDate?: boolean }) {
  const time = (value: string) => formatInTimezone(value, timezone, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return <article className="session-card">
    <div className="session-card-main"><SubjectMark name={task.subject} />
      <div className="session-card-copy"><div className="inline-meta"><SubjectBadge name={task.subject} /><span>{task.minutes} phút</span></div><h3 className="session-card-title">{task.title}</h3>
        <div className="session-card-time"><ClockCircleOutlined /> {showDate && `${formatInTimezone(task.start, timezone, { weekday: "short", day: "2-digit", month: "2-digit" })} · `}{time(task.start)} – {time(task.end)}</div>
      </div><div className="session-card-actions"><StatusBadge status={task.status} />{action}</div>
    </div>
    {(task.description || task.aiReason || task.method) && <details className="session-guidance"><summary><span className="method-tag"><ThunderboltOutlined /> {task.aiStatus === "generated" ? "Gợi ý AI" : "Gợi ý hệ thống"}</span> {methodLabels[task.method ?? ""] ?? "Cách học phù hợp"}</summary>
      {task.description && <p>{task.description}</p>}{task.aiReason && <p>{displayTaskReason(task.aiReason)}</p>}
    </details>}
  </article>;
}
