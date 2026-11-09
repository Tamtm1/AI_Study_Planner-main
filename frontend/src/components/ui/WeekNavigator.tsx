import { Button, Tooltip } from "antd";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import { dateFromKey, dateKey, formatDateKey, shiftDate } from "@/features/students/utils/week";

export function WeekNavigator({ week, currentWeek, onChange }: { week: string; currentWeek: string; onChange: (week: string) => void }) {
  const end = dateKey(shiftDate(dateFromKey(week), 6));
  return <div className="week-nav" aria-label="Chọn tuần học">
    <Tooltip title="Tuần trước"><Button icon={<LeftOutlined />} aria-label="Tuần trước" onClick={() => onChange(dateKey(shiftDate(dateFromKey(week), -7)))} /></Tooltip>
    <span className="week-nav-range">{formatDateKey(week, { day: "2-digit", month: "2-digit" })} – {formatDateKey(end, { day: "2-digit", month: "2-digit" })}</span>
    <Tooltip title="Tuần sau"><Button icon={<RightOutlined />} aria-label="Tuần sau" onClick={() => onChange(dateKey(shiftDate(dateFromKey(week), 7)))} /></Tooltip>
    <Button disabled={week === currentWeek} onClick={() => onChange(currentWeek)}>Tuần này</Button>
  </div>;
}
