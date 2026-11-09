import dayjs from "dayjs";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, DatePicker, Progress, Select, Tag } from "antd";
import { CheckCircleOutlined, ClockCircleOutlined, ReadOutlined, ReloadOutlined, BarChartOutlined, CalendarOutlined } from "@ant-design/icons";
import { dashboardApi } from "@/features/dashboard/api/dashboardApi";
import { studentsApi } from "@/features/students/api/studentsApi";
import { PageHeader } from "@/components/ui/PageHeader";
import { SubjectProgress } from "@/components/ui/SubjectProgress";
import { SubjectMark } from "@/components/ui/SubjectBadge";
import { LoadingState } from "@/components/ui/LoadingState";
import { WeekNavigator } from "@/components/ui/WeekNavigator";
import { WeeklyStudyChart } from "@/components/ui/WeeklyStudyChart";
import { EmptyState } from "@/components/common/EmptyState";
import { StatCard } from "@/components/common/StatCard";
import { dateKey, formatDateKey, formatInTimezone, mondayOf } from "@/features/students/utils/week";
import { useStudyWeek } from "@/features/students/utils/useStudyWeek";
import { LearningEvidenceReport } from "@/features/learning/components/LearningEvidenceReport";
import { learningApi } from "@/features/learning/api/learningApi";

export default function MonitorPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const students = useQuery({ queryKey: ["students"], queryFn: studentsApi.list });
  const learningStatus = useQuery({ queryKey: ["learning-status"], queryFn: learningApi.status, staleTime: 60_000, retry: false });
  const student = students.data?.find(item => item.id === params.get("student")) ?? students.data?.[0];
  const { week: selectedWeek, currentWeek, setWeek } = useStudyWeek(student?.timezone ?? "Asia/Ho_Chi_Minh");
  const query = useQuery({
    queryKey: ["student-dashboard", student?.id, selectedWeek],
    queryFn: () => dashboardApi.student(student!.id, selectedWeek), enabled: !!student?.id,
  });
  const report = query.data;
  const week = report?.week;
  const maxMinutes = Math.max(week?.planned_minutes ?? 0, week?.actual_minutes ?? 0, 1);
  const due = report?.subjects.reduce((n, subject) => n + subject.review_due_topics, 0) ?? 0;
  const selectStudent = (id: string) => {
    const next = new URLSearchParams(params); next.set("student", id); setParams(next);
  };
  return <div className="page-stack">
    <PageHeader eyebrow="NHÌN LẠI TỪNG BƯỚC TIẾN" title="Báo cáo học tập" description="Chọn học sinh và tuần để xem thời gian phiên hoàn thành, các phiên hoàn thành và phản hồi của con."
      action={<Select aria-label="Chọn học sinh" style={{ minWidth: 220, maxWidth: "100%" }} placeholder="Chọn học sinh" loading={students.isLoading} value={student?.id} onChange={selectStudent} options={(students.data ?? []).map(item => ({ value: item.id, label: item.full_name }))} />} />
    {students.isLoading ? <LoadingState /> : students.isError ? <Alert type="error" showIcon title="Không tải được danh sách học sinh" action={<Button onClick={() => void students.refetch()}>Thử lại</Button>} /> : !student ? <Card><EmptyState icon={<BarChartOutlined />} title="Chưa có dữ liệu học sinh" description="Thêm hồ sơ và tạo kế hoạch để bắt đầu theo dõi." action={<Button type="primary" onClick={() => navigate("/parent/dashboard")}>Về hồ sơ học sinh</Button>} /></Card> : <>
      <div className="report-toolbar">
        <WeekNavigator week={selectedWeek} currentWeek={currentWeek} onChange={setWeek} />
        <DatePicker aria-label="Chọn ngày trong tuần báo cáo" value={dayjs(selectedWeek)} format="DD/MM/YYYY" allowClear={false} inputReadOnly
          disabledDate={value => value.year() < 2000 || value.year() > 2100}
          onChange={value => { if (value) setWeek(dateKey(mondayOf(value.toDate()))); }} />
        <Button icon={<CalendarOutlined aria-hidden />} onClick={() => navigate(`/parent/students/${student.id}/setup?tab=preview&week=${selectedWeek}`)}>Xem kế hoạch tuần</Button>
      </div>
      {query.isLoading ? <LoadingState /> : query.isError || !report || !week ? <Alert type="error" showIcon title="Không tải được báo cáo tuần" action={<Button onClick={() => void query.refetch()}>Thử lại</Button>} /> : <>
        <div className="week-summary"><strong>{report.student.full_name} · Lớp {report.student.grade}</strong><span>Tuần {formatDateKey(report.week_start, { day: "2-digit", month: "2-digit" })} – {formatDateKey(report.week_end, { day: "2-digit", month: "2-digit", year: "numeric" })}</span></div>
        <div className="stats-grid">
          <StatCard title="Tỷ lệ hoàn thành" value={week.completion_rate} suffix="%" icon={<CheckCircleOutlined />} subtitle={`${week.completed_tasks} / ${week.total_tasks} phiên trong tuần được chọn`} />
          <StatCard title="Phiên đã hoàn thành" value={week.completed_tasks} suffix="phiên" icon={<ReadOutlined />} tone="blue" subtitle="Kết quả đã được lưu" />
          <StatCard title="Thời gian phiên hoàn thành" value={week.actual_minutes} suffix="phút" icon={<ClockCircleOutlined />} tone="peach" subtitle={`Kế hoạch: ${week.planned_minutes} phút`} />
          <StatCard title="Chủ đề cần ôn hiện tại" value={due} icon={<ReloadOutlined />} tone="lavender" subtitle="Đến hạn theo mức độ ghi nhớ" />
        </div>
        {learningStatus.data?.enabled && <LearningEvidenceReport studentId={student.id} from={report.week_start} to={report.week_end} />}
        <Card title="Thời gian học từng ngày"><WeeklyStudyChart days={report.daily} /></Card>
        <div className="equal-columns">
          <Card title="Tiến độ theo môn hiện tại"><p className="panel-intro">Mức độ nắm vững tích lũy đến hiện tại; không thay đổi khi chọn tuần báo cáo.</p><SubjectProgress subjects={report.subjects} /></Card>
          <Card title="Kết quả tuần được chọn"><div className="subject-progress-list">
            <div><div className="subject-progress-heading"><strong style={{ fontSize: 13 }}>Thời lượng kế hoạch</strong><span className="subject-progress-number">{week.planned_minutes} phút</span></div><Progress percent={Math.round(week.planned_minutes * 100 / maxMinutes)} showInfo={false} strokeColor="var(--blue-text)" /></div>
            <div><div className="subject-progress-heading"><strong style={{ fontSize: 13 }}>Thời gian phiên hoàn thành</strong><span className="subject-progress-number">{week.actual_minutes} phút</span></div><Progress percent={Math.round(week.actual_minutes * 100 / maxMinutes)} showInfo={false} /></div>
            <div className="soft-panel"><div className="inline-meta"><Tag color="success">{week.completed_tasks} hoàn thành</Tag><Tag color="processing">{week.in_progress_tasks} đang học</Tag><Tag>{week.pending_tasks} chờ thực hiện</Tag><Tag color="gold">{week.skipped_tasks} bỏ qua</Tag>{week.missed_tasks > 0 && <Tag color="gold">{week.missed_tasks} bỏ lỡ</Tag>}</div><p className="muted" style={{ fontSize: 12, margin: "12px 0 0" }}>Phiên bỏ qua vẫn được tính trong tổng phiên và thời lượng kế hoạch. Khi lưu trữ, kết quả hoàn thành/bỏ qua được giữ; phiên chờ đã hủy được loại khỏi báo cáo.</p></div>
          </div></Card>
        </div>
        <div className="equal-columns">
          <Card title="Chủ đề đến hạn ôn hiện tại">{report.review_due_topics.length ? report.review_due_topics.map(topic => <div className="review-row" key={topic.topic_id}><SubjectMark name={topic.subject_name} small /><div><strong>{topic.title}</strong><p>{topic.subject_name} · {topic.next_review_at ? `Đến hạn ${formatDateKey(topic.next_review_at.slice(0, 10), { day: "numeric", month: "numeric" })}` : "Đến hạn"}</p></div></div>) : <EmptyState compact icon={<CheckCircleOutlined />} description="Chưa có chủ đề đến hạn ôn." />}</Card>
          <Card title="Phản hồi trong tuần" extra={<span className="muted" style={{ fontSize: 11 }}>Tối đa 5 phiên gần nhất</span>}>{report.recent_activity.length ? report.recent_activity.map(activity => <div className="review-row" key={activity.id}><SubjectMark name={activity.subject_name ?? "Học tập"} small /><div style={{ flex: 1 }}><strong>{activity.title}</strong><p>{activity.completed_at ? formatInTimezone(activity.completed_at, report.timezone, { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) : "Đã hoàn thành"} · {activity.actual_minutes ?? activity.estimated_minutes} phút</p>{activity.confidence_rating != null && <p>Ghi nhớ {activity.confidence_rating}/5{activity.difficulty_rating != null ? ` · Độ khó ${activity.difficulty_rating}/5` : ""}</p>}{activity.feedback_note && <p>{activity.feedback_note}</p>}</div><CheckCircleOutlined style={{ color: "var(--primary)", marginTop: 4 }} /></div>) : <EmptyState compact description="Chưa có phiên hoàn thành trong tuần được chọn. Phản hồi sẽ xuất hiện khi con lưu kết quả." />}</Card>
        </div>
      </>}
    </>}
  </div>;
}
