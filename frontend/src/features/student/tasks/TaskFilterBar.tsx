import { Button, Input, Segmented, Select } from "antd";
import { AppstoreOutlined, ClockCircleOutlined, SearchOutlined, UnorderedListOutlined } from "@ant-design/icons";

interface TaskFilterBarProps {
  statusFilter: string; onStatusChange: (value:string) => void; subjectFilter: string; onSubjectChange: (value:string) => void;
  subjects?: string[]; searchQuery: string; onSearchChange: (value:string) => void;
  viewMode: "table" | "kanban"; onViewModeChange: (mode:"table"|"kanban") => void; onOpenPomodoro: () => void;
}
export function TaskFilterBar({ statusFilter, onStatusChange, subjectFilter, onSubjectChange, subjects = [], searchQuery, onSearchChange, viewMode, onViewModeChange, onOpenPomodoro }: TaskFilterBarProps) {
  return <div className="task-filter-bar">
    <div className="task-filter-controls">
      <Input prefix={<SearchOutlined />} placeholder="Tìm bài học..." aria-label="Tìm phiên học" value={searchQuery} onChange={event => onSearchChange(event.target.value)} className="task-search-input" style={{ width:220 }} allowClear />
      <Select aria-label="Lọc trạng thái" value={statusFilter} onChange={onStatusChange} className="task-filter-select" style={{ width:160 }} options={[
        { label:"Tất cả trạng thái", value:"all" }, { label:"Chờ thực hiện", value:"pending" }, { label:"Đang học", value:"in_progress" }, { label:"Đã hoàn thành", value:"completed" }, { label:"Đã bỏ qua", value:"skipped" }, { label:"Đã lỡ", value:"missed" }, { label:"Đã thay lịch", value:"rescheduled" },
      ]} />
      <Select aria-label="Lọc môn học" value={subjectFilter} onChange={onSubjectChange} className="task-filter-select" style={{ width:155 }} options={[{ label:"Tất cả môn", value:"all" }, ...subjects.map(name => ({ label:name, value:name }))]} />
    </div>
    <div className="task-filter-actions">
      <Button icon={<ClockCircleOutlined />} onClick={onOpenPomodoro}>Đồng hồ Pomodoro</Button>
      <Segmented className="task-view-toggle" aria-label="Cách hiển thị phiên học" value={viewMode} onChange={value => onViewModeChange(value as "table"|"kanban")} options={[
        { value:"table", title:"Danh sách", icon:<UnorderedListOutlined />, label:<span className="sr-only">Danh sách</span> }, { value:"kanban", title:"Theo trạng thái", icon:<AppstoreOutlined />, label:<span className="sr-only">Theo trạng thái</span> },
      ]} />
    </div>
  </div>;
}
