import { Tooltip } from "antd";
import type { DashboardDay } from "@/features/dashboard/api/dashboardApi";
import { formatDateKey } from "@/features/students/utils/week";

export function WeeklyStudyChart({ days }: { days: DashboardDay[] }) {
  const maximum = Math.max(...days.flatMap(day => [day.planned_minutes, day.actual_minutes]), 1);
  return <figure className="weekly-study-chart" aria-label="Thời gian học từng ngày">
    <div className="study-chart-legend"><span><i className="study-chart-dot is-planned" />Kế hoạch</span><span><i className="study-chart-dot is-actual" />Phiên hoàn thành</span><span className="muted">Đơn vị: phút</span></div>
    <div className="study-chart-days">{days.map((day, index) => <Tooltip key={day.date} title={<div>
      <strong>{formatDateKey(day.date, { weekday: "long", day: "numeric", month: "numeric" })}</strong>
      <div>Kế hoạch: {day.planned_minutes} phút · Phiên hoàn thành: {day.actual_minutes} phút</div>
      <div>{day.completed_tasks}/{day.total_tasks} phiên hoàn thành{day.skipped_tasks ? ` · ${day.skipped_tasks} bỏ qua` : ""}</div>
    </div>}>
      <div className="study-chart-day" tabIndex={0} aria-label={`${formatDateKey(day.date, { weekday: "long", day: "numeric", month: "numeric" })}: kế hoạch ${day.planned_minutes} phút, phiên hoàn thành ${day.actual_minutes} phút; hoàn thành ${day.completed_tasks}/${day.total_tasks} phiên, bỏ qua ${day.skipped_tasks} phiên`}>
        <div className="study-chart-bars" aria-hidden="true"><div className="study-chart-bar is-planned" style={{height:`${day.planned_minutes * 100 / maximum}%`}} /><div className="study-chart-bar is-actual" style={{height:`${day.actual_minutes * 100 / maximum}%`}} /></div>
        <strong>{index === 6 ? "CN" : `T${index + 2}`}</strong><span>{formatDateKey(day.date, { day: "2-digit", month: "2-digit" })}</span>
      </div>
    </Tooltip>)}</div>
    <figcaption>{days.some(day => day.total_tasks > 0) ? "Thời gian ghi nhận ở lần hoàn thành đầu tiên. Xem Bằng chứng học tập để xem riêng từng lượt luyện thêm." : "Tuần này chưa có phiên học. Chọn tuần đã tạo kế hoạch để xem báo cáo."}</figcaption>
  </figure>;
}
