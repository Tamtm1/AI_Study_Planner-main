import type { StudyTask } from "@/types";
import { SubjectBadge } from "@/components/ui/SubjectBadge";
import { TaskActions, TaskGuidance, TaskTime, type TaskActionsProps } from "./TaskPresentation";

const columns = [{ id:"pending", title:"Chờ thực hiện" }, { id:"in_progress", title:"Đang học" }, { id:"completed", title:"Đã hoàn thành" }, { id:"skipped", title:"Đã bỏ qua" }, { id:"missed", title:"Đã lỡ" }, { id:"rescheduled", title:"Đã thay lịch" }];
interface TaskKanbanBoardProps extends Omit<TaskActionsProps, "task"> { tasks: StudyTask[]; timezone: string }
export function TaskKanbanBoard({ tasks, timezone, ...actions }: TaskKanbanBoardProps) {
  return <div className="task-kanban-grid">{columns.map(column => {
    const items = tasks.filter(task => task.status === column.id);
    return <section className={`task-kanban-column is-${column.id}`} key={column.id}><div className="task-kanban-column-header"><span>{column.title}</span><span className="task-kanban-count">{items.length}</span></div>
      <div className="task-kanban-cards">{items.length ? items.map(task => <article className="task-kanban-card" key={task.id}><div className="inline-meta"><SubjectBadge name={task.subject} /><span>{task.estimatedMinutes}p</span></div><h3 className="task-kanban-title">{task.title}</h3><TaskTime task={task} timezone={timezone} /><div style={{ margin:"12px 0" }}><TaskGuidance task={task} /></div><TaskActions task={task} {...actions} /></article>) : <p className="muted" style={{ textAlign:"center",fontSize:12,margin:"24px 0" }}>Chưa có phiên ở trạng thái này</p>}</div>
    </section>;
  })}</div>;
}
