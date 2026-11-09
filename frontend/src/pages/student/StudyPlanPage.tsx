import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Alert, Button, Card, Progress, Tag } from "antd";
import { ArrowRightOutlined, CalendarOutlined, CheckCircleOutlined, ClockCircleOutlined, ReadOutlined, PlayCircleOutlined } from "@ant-design/icons";
import { studentsApi } from "@/features/students/api/studentsApi";
import { plannerInputsApi } from "@/features/students/api/plannerInputsApi";
import { dateKeyInTimezone, formatDateKey } from "@/features/students/utils/week";
import { useStudyWeek } from "@/features/students/utils/useStudyWeek";
import { PageHeader } from "@/components/ui/PageHeader";
import { WeekNavigator } from "@/components/ui/WeekNavigator";
import { LoadingState } from "@/components/ui/LoadingState";
import { SessionCard } from "@/components/ui/SessionCard";
import { SubjectMark } from "@/components/ui/SubjectBadge";
import { StatCard } from "@/components/common/StatCard";
import { EmptyState } from "@/components/common/EmptyState";
import { StatusBadge } from "@/components/common/StatusBadge";

const shortfallLabels = { INSUFFICIENT_TIME: "Chưa đủ giờ rảnh để đạt mục tiêu.", NO_ELIGIBLE_TOPICS: "Đã hết chủ đề đủ điều kiện để phân bổ.", MINIMUM_SESSION: "Khung giờ còn lại quá ngắn để tạo phiên học.", INSUFFICIENT_STUDY_CAPACITY: "Chưa đủ sức chứa trong giới hạn phiên học và khoảng nghỉ.", LEARNING_CONTENT_UNAVAILABLE: "Một số chủ đề chưa có bài học đủ điều kiện để xếp phiên." };

export default function StudyPlanPage() {
  const navigate = useNavigate();
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const student = useQuery({ queryKey: ["student", "me"], queryFn: studentsApi.me });
  const timezone = student.data?.timezone ?? "Asia/Ho_Chi_Minh";
  const { week, currentWeek, setWeek } = useStudyWeek(timezone);
  const history = useQuery({ queryKey: ["student-plan-history", student.data?.id], queryFn: () => plannerInputsApi.plans(student.data!.id), enabled: !!student.data?.id });
  const planQuery = useQuery({ queryKey: ["student-plan", student.data?.id, week, selectedPlanId], queryFn: () => selectedPlanId ? plannerInputsApi.plan(selectedPlanId) : plannerInputsApi.currentPlan(student.data!.id, week), enabled: !!student.data?.id });
  const plan = planQuery.data;
  const tasks = useMemo(() => [...(plan?.tasks ?? [])].sort((a,b) => a.start.localeCompare(b.start)), [plan?.tasks]);
  const scheduled = tasks.filter(task => ["pending", "in_progress", "completed"].includes(task.status));
  const completed = scheduled.filter(task => task.status === "completed").length;
  const bySubject = useMemo(() => {
    const result = new Map<string, { name: string; count: number; minutes: number; completed: number }>();
    for (const task of tasks.filter(t => ["pending", "in_progress", "completed"].includes(t.status))) {
      const item = result.get(task.subject_id) ?? { name: task.subject_name, count: 0, minutes: 0, completed: 0 };
      item.count++; item.minutes += task.planned_minutes; if (task.status === "completed") item.completed += task.planned_minutes;
      result.set(task.subject_id, item);
    }
    return [...result.entries()];
  }, [tasks]);
  const days = useMemo(() => [...new Set(tasks.map(task => dateKeyInTimezone(task.start, timezone)))].map(key => ({ key, tasks: tasks.filter(task => dateKeyInTimezone(task.start, timezone) === key) })), [tasks, timezone]);
  const changeWeek = (next: string) => { setSelectedPlanId(null); setWeek(next); };
  if (student.isLoading) return <LoadingState />;
  if (student.isError || !student.data) return <Alert type="error" showIcon title="Không tải được hồ sơ học sinh" action={<Button onClick={() => void student.refetch()}>Thử lại</Button>} />;
  const selectedStatus = history.data?.find(item => item.id === plan?.id)?.status;
  return <div className="page-stack">
    <PageHeader eyebrow="MỖI PHIÊN HỌC, MỘT BƯỚC TIẾN" title="Kế hoạch học tập" description="Các chủ đề được chia theo ngày, dựa trên lịch rảnh, mục tiêu và tiến độ của bạn."
      action={<WeekNavigator week={week} currentWeek={currentWeek} onChange={changeWeek} />} />
    {history.isError && <Alert type="warning" showIcon title="Không tải được lịch sử kế hoạch" action={<Button onClick={() => void history.refetch()}>Thử lại</Button>} />}
    {history.data && history.data.length > 0 && <div className="plan-history-scroll" aria-label="Các kế hoạch gần đây">{history.data.slice(0,6).map(item => <button
      className={`plan-history-button ${plan?.id === item.id ? "is-active" : ""}`} key={item.id} onClick={() => { setWeek(item.week_start); setSelectedPlanId(item.id); }}>
      <strong>{formatDateKey(item.week_start, { day: "2-digit", month: "2-digit", year: "numeric" })}</strong><span>{item.task_count} phiên · {item.status === "archived" ? "Đã lưu trữ" : item.status === "completed" ? "Đã hoàn thành" : "Kế hoạch đã tạo"}</span>
    </button>)}
    {history.data.length > 6 && <details className="soft-panel"><summary>Các kế hoạch trước đó (tối đa 20 gần nhất)</summary><div className="plan-history-scroll" style={{ marginTop: 12 }}>{history.data.slice(6).map(item => <Button key={item.id} onClick={() => { setWeek(item.week_start); setSelectedPlanId(item.id); }}>{item.week_start} · {item.task_count} phiên</Button>)}</div></details>}
    </div>}
    {planQuery.isLoading ? <LoadingState /> : planQuery.isError ? <Alert type="error" showIcon title="Không tải được kế hoạch tuần" action={<Button onClick={() => void planQuery.refetch()}>Thử lại</Button>} /> : !plan ? <Card><EmptyState icon={<CalendarOutlined />} title="Chưa có kế hoạch cho tuần này" description="Phụ huynh tạo kế hoạch trong phần thiết lập học sinh. Bạn cũng có thể chọn một kế hoạch đã tạo ở phía trên." action={<Button onClick={() => changeWeek(currentWeek)}>Về tuần hiện tại</Button>} /></Card> : <>
      <div className="week-summary"><strong>Tuần {formatDateKey(plan.week_start, { day: "2-digit", month: "2-digit" })} – {formatDateKey(plan.week_end, { day: "2-digit", month: "2-digit", year:"numeric" })} {selectedStatus && <StatusBadge status={selectedStatus} />}</strong><Button type="primary" aria-label="Mở phiên học" icon={<ArrowRightOutlined aria-hidden />} onClick={() => navigate(`/student/tasks?week=${plan.week_start}`)}>Mở phiên học</Button></div>
      {selectedStatus === "archived" && <Alert type="info" showIcon title="Đây là kế hoạch đã lưu trữ. Kết quả học được giữ lại; các phiên chưa học đã dừng." />}
      <div className="stats-grid">
        <StatCard title="Phiên hoàn thành" value={completed} suffix={`/ ${scheduled.length} phiên`} icon={<CheckCircleOutlined />} subtitle={`${scheduled.length ? Math.round(completed*100/scheduled.length) : 0}% phiên còn hiệu lực`} />
        <StatCard title="Thời lượng kế hoạch" value={plan.total_minutes} suffix="phút" icon={<ClockCircleOutlined />} tone="blue" subtitle="Tổng thời lượng lúc tạo kế hoạch" />
        <StatCard title="Môn được phân bổ" value={bySubject.length} suffix="môn" icon={<ReadOutlined />} tone="lavender" subtitle="Đúng các môn đã được chọn" />
        <StatCard title="Phiên đang học" value={scheduled.filter(task => task.status === "in_progress").length} suffix="phiên" icon={<PlayCircleOutlined />} tone="peach" subtitle="Giữ kết quả khi điều chỉnh lịch" />
      </div>
      <div className="two-column-grid">
        <section aria-label="Các phiên trong tuần">{days.length ? days.map(day => <div key={day.key}>
          <div className="plan-day-heading"><span className="plan-day-number">{day.key.slice(-2)}</span><div><h2>{formatDateKey(day.key, { weekday: "long", day: "numeric", month: "numeric" })}</h2><p>{day.tasks.length} phiên · {day.tasks.reduce((n,t) => n+t.planned_minutes,0)} phút</p></div></div>
          <div className="plan-day-content">{day.tasks.map(task => <SessionCard key={task.id} timezone={timezone} task={{ id: task.id, subject: task.subject_name, title: task.learning_unit_title ?? task.topic_title, start: task.start, end: task.end, minutes: task.planned_minutes, status: task.status, method: task.method, description: task.description || task.learning_objective, aiReason: task.ai_reason, aiStatus: task.ai_status }} />)}</div>
        </div>) : <Card><EmptyState description="Kế hoạch chưa có phiên học. Các phiên trước đó có thể đã đủ mục tiêu tuần." /></Card>}</section>
        <div className="page-stack">
          <Card title="Phân bổ theo môn">{bySubject.length ? <div className="subject-progress-list">{bySubject.map(([id, subject]) => <div key={id}>
            <div className="subject-progress-heading"><div className="subject-progress-name"><SubjectMark name={subject.name} small /><span>{subject.name}</span></div><span className="subject-progress-number">{subject.minutes} phút</span></div>
            <Progress percent={subject.minutes ? Math.round(subject.completed*100/subject.minutes) : 0} showInfo={false} size="small" />
            <div className="subject-progress-detail"><span>{subject.count} phiên</span><span>{subject.completed}/{subject.minutes} phút đã hoàn thành</span></div>
          </div>)}</div> : <EmptyState compact description="Chưa có phiên còn hiệu lực." />}</Card>
          {plan.goal_summary && <Card title="Mục tiêu của tuần"><div className="soft-panel"><span className="section-label">THỜI LƯỢNG MONG MUỐN</span><h3 style={{ margin: "8px 0", fontSize: 17 }}>Mục tiêu tuần: {plan.goal_summary.target_minutes} phút</h3><p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>Đã xếp lúc tạo kế hoạch: {plan.goal_summary.scheduled_minutes} phút.</p></div>
            {plan.goal_summary.shortfall_minutes > 0 ? <div style={{ marginTop: 16 }}><Tag color="gold">Còn thiếu {plan.goal_summary.shortfall_minutes} phút</Tag><p className="muted" style={{ fontSize: 12, margin: "8px 0 0" }}>{plan.goal_summary.shortfall_reason ? shortfallLabels[plan.goal_summary.shortfall_reason] : "Phụ huynh có thể điều chỉnh mục tiêu."} Giới hạn học và giờ nghỉ luôn được giữ.</p></div> : <p className="muted" style={{ fontSize: 12, margin: "16px 0 0" }}>Kế hoạch đã đạt mục tiêu thời lượng tại thời điểm tạo.</p>}
          </Card>}
          <div className="soft-panel"><span className="section-label">HỌC THEO NHỊP CỦA BẠN</span><p className="muted" style={{ fontSize:12, margin:"10px 0 0" }}>Mở bài học, tự luyện và nộp kiểm tra cuối phiên. Bài làm và kết quả ôn lại giúp hệ thống đề xuất phần cần củng cố tiếp theo.</p></div>
        </div>
      </div>
    </>}
  </div>;
}
