import { Card, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { StudyTask } from "@/types";
import { StatusBadge } from "@/components/common/StatusBadge";
import { PriorityBadge } from "@/components/common/PriorityBadge";
import { SubjectBadge } from "@/components/ui/SubjectBadge";
import { TaskActions, TaskGuidance, TaskTime, type TaskActionsProps } from "./TaskPresentation";

interface TaskListTableProps extends Omit<TaskActionsProps, "task"> {
  tasks: StudyTask[]; timezone: string; highlightedTaskId?: string;
}
export function TaskListTable({ tasks, timezone, highlightedTaskId, ...actions }: TaskListTableProps) {
  const columns: ColumnsType<StudyTask> = [
    { title: "Chủ đề & lịch học", key: "title", render: (_, task) => <div className="task-table-primary-cell">
      <span className={`task-table-title ${task.status === "completed" ? "is-completed" : ""}`}>{task.title}</span><TaskTime task={task} timezone={timezone} />
      {task.taskType === "review" && <Tag color="purple">Ôn tập</Tag>}<TaskGuidance task={task} />
    </div> },
    { title: "Môn", dataIndex:"subject", width:130, render: (name: string) => <SubjectBadge name={name} /> },
    { title: "Thời lượng", dataIndex:"estimatedMinutes", width:100, render: (minutes: number, task) => <div style={{ fontSize:12 }}>{minutes} phút{task.actualMinutes != null && <div className="muted" style={{ fontSize:11 }}>Phiên hoàn thành {task.actualMinutes}p</div>}</div> },
    { title: "Ưu tiên", dataIndex:"priority", width:115, render: (priority: number) => <PriorityBadge priority={priority} /> },
    { title: "Trạng thái", dataIndex:"status", width:135, render: (status: StudyTask["status"]) => <StatusBadge status={status} /> },
    { title: "Thao tác", key:"action", fixed:"right", width:190, render: (_,task) => <TaskActions task={task} {...actions} /> },
  ];
  const initialPage = Math.max(1, Math.floor(tasks.findIndex(task => task.id === highlightedTaskId)/8)+1);
  return <><div className="task-list-table-shell"><Table key={highlightedTaskId ?? "all"} className="task-list-table" columns={columns} dataSource={tasks} rowKey="id"
    rowClassName={task => task.id === highlightedTaskId ? "task-highlighted" : ""} scroll={{ x:940 }} pagination={{ defaultCurrent:initialPage, pageSize:8, showSizeChanger:false, showTotal:total => `${total} phiên học` }} /></div>
    <div className="task-mobile-list">{tasks.map(task => <Card key={task.id} className={`task-mobile-card ${task.id === highlightedTaskId ? "task-highlighted" : ""}`} size="small">
      <div className="inline-meta"><SubjectBadge name={task.subject} /><span>{task.estimatedMinutes} phút</span><StatusBadge status={task.status} /></div>
      <h3 className="task-mobile-title" style={{ margin:"12px 0 8px" }}>{task.title}</h3><TaskTime task={task} timezone={timezone} />
      <div style={{ margin:"12px 0" }}><TaskGuidance task={task} /></div><TaskActions task={task} {...actions} />
    </Card>)}</div>
  </>;
}
