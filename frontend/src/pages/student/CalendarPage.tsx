import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Alert, Button } from "antd";
import { ArrowRightOutlined, CalendarOutlined, ReadOutlined } from "@ant-design/icons";
import { plannerInputsApi } from "@/features/students/api/plannerInputsApi";
import { studentsApi } from "@/features/students/api/studentsApi";
import { tasksApi } from "@/features/student/api/tasksApi";
import { dateFromKey, dateKey, dateKeyInTimezone, formatDateKey, formatInTimezone, shiftDate, todayInTimezone } from "@/features/students/utils/week";
import { useStudyWeek } from "@/features/students/utils/useStudyWeek";
import { PageHeader } from "@/components/ui/PageHeader";
import { WeekNavigator } from "@/components/ui/WeekNavigator";
import { LoadingState } from "@/components/ui/LoadingState";
import { StatusBadge } from "@/components/common/StatusBadge";
import { subjectAppearance } from "@/lib/subjectAppearance";

export default function CalendarPage() {
  const navigate = useNavigate();
  const student = useQuery({ queryKey: ["student", "me"], queryFn: studentsApi.me });
  const timezone = student.data?.timezone ?? "Asia/Ho_Chi_Minh";
  const { week, weekEnd, currentWeek, setWeek } = useStudyWeek(timezone);
  const tasks = useQuery({ queryKey: ["student-tasks", student.data?.id, week, weekEnd], queryFn: () => tasksApi.list(student.data!.id, week, weekEnd), enabled: !!student.data?.id });
  const schoolSchedule = useQuery({
    queryKey: ["schedule", student.data?.id, "school-schedule"],
    queryFn: () => plannerInputsApi.slots(student.data!.id, "school-schedule"),
    enabled: !!student.data?.id,
  });
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const key = dateKey(shiftDate(dateFromKey(week), index));
    const schoolItems = (schoolSchedule.data ?? [])
      .filter((s) => s.weekday === index)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
    return {
      key,
      schoolItems,
      items: (tasks.data ?? []).filter(task => dateKeyInTimezone(task.scheduled_start, timezone) === key).sort((a,b) => a.scheduled_start.localeCompare(b.scheduled_start)),
    };
  }), [week, tasks.data, schoolSchedule.data, timezone]);
  const today = dateKey(todayInTimezone(timezone));
  if (student.isLoading) return <LoadingState />;
  if (student.isError || !student.data) return <Alert type="error" showIcon title="Không tải được hồ sơ học sinh" action={<Button onClick={() => void student.refetch()}>Thử lại</Button>} />;
  const time = (value: string) => formatInTimezone(value, timezone, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return <div className="page-stack">
    <PageHeader eyebrow="SẮP XẾP NHỊP HỌC" title="Lịch học tuần" description="Một cái nhìn rõ ràng về các phiên học, khoảng nghỉ và tiến độ trong tuần."
      action={<WeekNavigator week={week} currentWeek={currentWeek} onChange={setWeek} />} />
    <div className="week-summary"><strong><CalendarOutlined /> {formatDateKey(week, { month: "long", year: "numeric" })}</strong><span>{tasks.data?.length ?? 0} phiên · {tasks.data?.reduce((n,t) => n+t.estimated_minutes,0) ?? 0} phút kế hoạch · Giờ theo {timezone === "Asia/Ho_Chi_Minh" ? "Việt Nam" : timezone}</span></div>
    {tasks.isLoading ? <LoadingState /> : tasks.isError ? <Alert type="error" showIcon title="Không tải được lịch học" action={<Button onClick={() => void tasks.refetch()}>Thử lại</Button>} /> : <div className="calendar-week">
      {days.map(({ key, schoolItems, items }) => (
        <section
          key={key}
          className={`calendar-day ${key === today ? "is-today" : ""} ${!items.length && !schoolItems.length ? "is-empty" : ""}`}
          aria-label={formatDateKey(key, { weekday: "long", day: "numeric", month: "numeric" })}
        >
          <header className="calendar-day-heading">
            <h2>{formatDateKey(key, { weekday: "long" })}{key === today && " · Hôm nay"}</h2>
            <span className="calendar-date-number">{key.slice(-2)}</span>
          </header>

          {schoolItems.length > 0 && (
            <div style={{ marginBottom: 12, paddingBottom: 8, borderBottom: "1px dashed #e2e8f0" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#2563eb", marginBottom: 6, display: "flex", alignItems: "center", gap: 4 }}>
                <ReadOutlined /> Ở TRƯỜNG ({schoolItems.length} tiết)
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {schoolItems.map((slot) => (
                  <div
                    key={slot.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "4px 8px",
                      background: "#eff6ff",
                      borderRadius: 4,
                      borderLeft: "3px solid #3b82f6",
                      fontSize: 12,
                    }}
                  >
                    <strong style={{ color: "#1e3a8a", fontSize: 12 }}>{slot.subject_name}</strong>
                    <span style={{ color: "#64748b", fontSize: 10 }}>{slot.start_time}–{slot.end_time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!items.length ? (
            <div className="calendar-day-empty">
              {schoolItems.length ? "Không có bài tập thêm" : "Chưa xếp phiên học"}
            </div>
          ) : (
            items.map(task => (
              <article className="calendar-task" key={task.id} data-tone={subjectAppearance(task.subject_name ?? "").tone}>
                <span className="calendar-task-time">{time(task.scheduled_start)} – {time(task.scheduled_end)}</span>
                <strong>{task.learning_unit_title ?? task.topic_title ?? task.title}</strong>
                <small>{task.subject_name ?? "Học tập"} · {task.estimated_minutes} phút</small>
                <StatusBadge status={task.status} />
                <button className="calendar-task-link" onClick={() => navigate(`/student/tasks?week=${week}&task=${task.id}`)}>
                  Xem phiên học <ArrowRightOutlined />
                </button>
              </article>
            ))
          )}
        </section>
      ))}
    </div>}
  </div>;
}
