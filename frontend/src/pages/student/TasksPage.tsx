import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Alert, App, Button, Card, Collapse, Input } from "antd";
import { Modal } from "@/components/ui/Modal";
import { CheckCircleOutlined, ClockCircleOutlined, PlayCircleOutlined, ReadOutlined, CalendarOutlined } from "@ant-design/icons";
import type { StudyTask } from "@/types";
import { studentsApi } from "@/features/students/api/studentsApi";
import { progressApi } from "@/features/student/api/progressApi";
import { tasksApi, type StudentTask } from "@/features/student/api/tasksApi";
import { TaskFilterBar } from "@/features/student/tasks/TaskFilterBar";
import { TaskAgenda, NextSessionCard } from "@/features/learning/components/TaskAgenda";
import { interactiveTask } from "@/features/learning/learningUtils";
import { TaskKanbanBoard } from "@/features/student/tasks/TaskKanbanBoard";
import { TaskFeedbackModal } from "@/features/student/tasks/TaskFeedbackModal";
import { PomodoroDrawer } from "@/features/student/tasks/PomodoroDrawer";
import { useStudyWeek } from "@/features/students/utils/useStudyWeek";
import { WeekNavigator } from "@/components/ui/WeekNavigator";
import { PageHeader } from "@/components/ui/PageHeader";
import { LoadingState } from "@/components/ui/LoadingState";
import { SubjectProgress } from "@/components/ui/SubjectProgress";
import { SubjectMark } from "@/components/ui/SubjectBadge";
import { StatCard } from "@/components/common/StatCard";
import { EmptyState } from "@/components/common/EmptyState";

const toStudyTask = (task: StudentTask): StudyTask => ({
  id: task.id, planId: task.plan_id, title: task.learning_unit_title ?? task.topic_title ?? task.title,
  subject: task.subject_name ?? "Học tập", taskType: task.task_type, status: task.status,
  scheduledStart: task.scheduled_start, scheduledEnd: task.scheduled_end,
  estimatedMinutes: task.estimated_minutes, actualMinutes: task.actual_minutes ?? undefined,
  priority: Math.max(1, Math.min(5, task.priority)) as StudyTask["priority"],
  difficultyRating: task.difficulty_rating ?? undefined, feedbackNote: task.feedback_note ?? undefined,
  nextReviewDate: task.next_review_at ?? undefined, studyMethod: task.method,
  studyDescription: task.description, aiReason: task.ai_reason ?? undefined, aiStatus: task.ai_status,
  learningUnitId: task.learning_unit_id ?? undefined, learningUnitVersionId: task.learning_unit_version_id ?? undefined, completionPolicy: task.completion_policy,
});
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").toLowerCase();

export default function TasksPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search] = useSearchParams();
  const eventKeys = useRef(new Map<string, string>());
  const eventFor = (taskId: string, action: string) => {
    const key = `${taskId}:${action}`;
    if (!eventKeys.current.has(key)) eventKeys.current.set(key, crypto.randomUUID());
    return eventKeys.current.get(key)!;
  };
  const [statusFilter, setStatusFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "kanban">("table");
  const [pomodoroOpen, setPomodoroOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<StudyTask | null>(null);
  const [skipTask, setSkipTask] = useState<StudyTask | null>(null);
  const [skipReason, setSkipReason] = useState("");
  const student = useQuery({ queryKey: ["student", "me"], queryFn: studentsApi.me });
  const timezone = student.data?.timezone ?? "Asia/Ho_Chi_Minh";
  const { week, weekEnd, currentWeek, setWeek } = useStudyWeek(timezone);
  const id = student.data?.id;
  const tasks = useQuery({ queryKey: ["student-tasks", id, week, weekEnd], queryFn: () => tasksApi.list(id!, week, weekEnd), enabled: !!id });
  const subjects = useQuery({ queryKey: ["progress", id, "subjects"], queryFn: () => progressApi.subjects(id!), enabled: !!id });
  const topics = useQuery({ queryKey: ["progress", id, "topics"], queryFn: () => progressApi.topics(id!), enabled: !!id });
  const refreshData = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["student-tasks", id] }),
    queryClient.invalidateQueries({ queryKey: ["progress", id] }),
    queryClient.invalidateQueries({ queryKey: ["student-plan", id] }),
    queryClient.invalidateQueries({ queryKey: ["student-plan-history", id] }),
    queryClient.invalidateQueries({ queryKey: ["student-dashboard"] }),
    queryClient.invalidateQueries({ queryKey: ["parent-dashboard"] }),
  ]);
  const start = useMutation({ mutationFn: (task: StudyTask) => tasksApi.start(task.id, eventFor(task.id, "start")),
    onSuccess: async (_, task) => { eventKeys.current.delete(`${task.id}:start`); await refreshData(); message.success("Đã bắt đầu phiên học"); },
    onError: async () => { await refreshData(); message.error("Phiên học đã đổi trạng thái hoặc không thể bắt đầu"); } });
  const complete = useMutation({ mutationFn: ({ task, feedback }: { task: StudyTask; feedback: { actual_minutes: number; difficulty_rating: number; confidence_rating: number; feedback_note?: string } }) => tasksApi.complete(task.id, { event_id: eventFor(task.id, "complete"), ...feedback }),
    onSuccess: (result, { task }) => { eventKeys.current.delete(`${task.id}:complete`); message.success(result.mastery == null ? "Đã lưu kết quả học" : `Đã lưu kết quả · nắm vững ước lượng ${Math.round(result.mastery)}%`); void refreshData(); },
    onError: async () => { await refreshData(); message.error("Không thể lưu kết quả; trạng thái phiên học đã được làm mới"); } });
  const skip = useMutation({ mutationFn: ({ task, note }: { task: StudyTask; note?: string }) => tasksApi.skip(task.id, eventFor(task.id, "skip"), note),
    onSuccess: async (_, { task }) => { eventKeys.current.delete(`${task.id}:skip`); setSkipTask(null); setSkipReason(""); await refreshData(); message.success("Đã bỏ qua phiên học"); },
    onError: async () => { await refreshData(); message.error("Phiên học đã đổi trạng thái hoặc không thể bỏ qua"); } });
  const mapped = useMemo(() => (tasks.data ?? []).map(toStudyTask).sort((a,b) => a.scheduledStart.localeCompare(b.scheduledStart)), [tasks.data]);
  const filtered = useMemo(() => mapped.filter(task => (statusFilter === "all" || task.status === statusFilter) && (subjectFilter === "all" || task.subject === subjectFilter) && (!searchQuery.trim() || normalize(`${task.title} ${task.subject}`).includes(normalize(searchQuery.trim())))), [mapped, statusFilter, subjectFilter, searchQuery]);
  const busy = start.isPending || complete.isPending || skip.isPending;
  const changeWeek = (next: string) => { setWeek(next); setStatusFilter("all"); setSubjectFilter("all"); setSearchQuery(""); };
  if (student.isLoading) return <LoadingState />;
  if (student.isError || !student.data) return <Alert showIcon type="error" title="Không tải được hồ sơ học sinh" action={<Button onClick={() => void student.refetch()}>Thử lại</Button>} />;
  const completed = mapped.filter(task => task.status === "completed");
  const openLearning = (task: StudyTask) => navigate(`/student/tasks/${task.id}/learn`);
  const actionProps = { busy, onCompleteClick: (task: StudyTask) => interactiveTask(task) ? openLearning(task) : setSelectedTask(task), onStartClick: (task: StudyTask) => interactiveTask(task) ? openLearning(task) : start.mutate(task), onSkipClick: (task: StudyTask) => { if (interactiveTask(task)) { setSkipTask(task); setSkipReason(""); } else skip.mutate({ task }); } };
  const nextTask = mapped.find(task => task.status === "in_progress") ?? mapped.find(task => task.status === "pending") ?? mapped.find(task => task.status === "missed");
  return <div className="page-stack task-page">
    <PageHeader eyebrow="HỌC TỪNG BƯỚC, TIẾN MỖI NGÀY" title="Phiên học" description="Chọn một bài, tự thử cách làm và biết rõ phần nào cần ôn tiếp."
      action={<WeekNavigator week={week} currentWeek={currentWeek} onChange={changeWeek} />} />
    <div className="stats-grid">
      <StatCard title="Phiên trong tuần" value={mapped.length} suffix="phiên" icon={<ReadOutlined />} subtitle="Các phiên và lịch sử đã lưu" />
      <StatCard title="Đã hoàn thành" value={completed.length} suffix="phiên" icon={<CheckCircleOutlined />} tone="blue" subtitle="Xem kết quả để biết mức nắm vững" />
      <StatCard title="Đang học" value={mapped.filter(task => task.status === "in_progress").length} suffix="phiên" icon={<PlayCircleOutlined />} tone="peach" subtitle="Hoàn thành để lưu kết quả học" />
      <StatCard title="Thời gian phiên hoàn thành" value={completed.reduce((n,t) => n+(t.actualMinutes ?? 0),0)} suffix="phút" icon={<ClockCircleOutlined />} tone="lavender" subtitle="Thời gian của phiên đã hoàn thành" />
    </div>
    {nextTask && !tasks.isLoading && <NextSessionCard task={nextTask} busy={busy} onOpen={() => interactiveTask(nextTask) ? openLearning(nextTask) : document.getElementById(`task-${nextTask.id}`)?.scrollIntoView({ block: "center", behavior: "smooth" })} />}
    {mapped.some(task => task.status === "missed") && <Alert type="warning" showIcon title={`${mapped.filter(task => task.status === "missed").length} phiên đã bỏ lỡ`} description="Em có thể chọn Học bù để làm phiên này hoặc nhờ phụ huynh dời giờ trong tuần. Phiên bỏ lỡ vẫn được giữ trong báo cáo." />}
    <TaskFilterBar statusFilter={statusFilter} onStatusChange={setStatusFilter} subjectFilter={subjectFilter} onSubjectChange={setSubjectFilter} subjects={[...new Set(mapped.map(task => task.subject))]} searchQuery={searchQuery} onSearchChange={setSearchQuery} viewMode={viewMode} onViewModeChange={setViewMode} onOpenPomodoro={() => setPomodoroOpen(true)} />
    {tasks.isLoading ? <LoadingState /> : tasks.isError ? <Alert type="error" showIcon title="Không tải được phiên học trong tuần" action={<Button onClick={() => void tasks.refetch()}>Thử lại</Button>} /> : !mapped.length ? <Card><EmptyState icon={<CalendarOutlined />} title="Tuần này chưa có phiên học" description="Chọn tuần có kế hoạch hoặc nhờ phụ huynh tạo lịch học cho tuần này." /></Card> : !filtered.length ? <Card><EmptyState title="Không có phiên phù hợp" description="Thử chọn môn, trạng thái hoặc từ khóa khác." action={<Button onClick={() => { setStatusFilter("all"); setSubjectFilter("all"); setSearchQuery(""); }}>Xóa bộ lọc</Button>} /></Card> : viewMode === "table" ? <TaskAgenda key={week} tasks={filtered} timezone={timezone} highlightedTaskId={search.get("task") ?? undefined} onOpenResult={openLearning} {...actionProps} /> : <TaskKanbanBoard tasks={filtered} timezone={timezone} {...actionProps} />}
    <Collapse items={[{ key:"progress", label:"Tiến độ theo môn và chủ đề cần ôn", children: <div className="equal-columns"><div>{subjects.isLoading ? <LoadingState compact /> : subjects.isError ? <Alert type="warning" title="Không tải được tiến độ" /> : <SubjectProgress subjects={subjects.data ?? []} />}</div><div>{topics.isLoading ? <LoadingState compact /> : topics.isError ? <Alert type="warning" title="Không tải được chủ đề ôn tập" /> : (topics.data ?? []).filter(topic => topic.review_due).length ? topics.data!.filter(topic => topic.review_due).map(topic => <div className="review-row" key={topic.topic_id}><SubjectMark name={topic.subject_name} small /><div><strong>{topic.title}</strong><p>{topic.subject_name} · {topic.sessions_count} lần học</p></div></div>) : <EmptyState compact description="Chưa có chủ đề đến hạn ôn." />}</div></div> }]} />
    <PomodoroDrawer open={pomodoroOpen} onClose={() => setPomodoroOpen(false)} />
    <Modal open={!!skipTask} title="Bỏ qua phiên học" onCancel={() => { if (!skip.isPending) setSkipTask(null); }} okText="Bỏ qua phiên" cancelText="Tiếp tục học" confirmLoading={skip.isPending} okButtonProps={{ disabled: skipReason.trim().length < 5 }} onOk={() => { if (skipTask) skip.mutate({ task: skipTask, note: skipReason.trim() }); }}><p>Phiên vẫn được giữ trong báo cáo và không làm tăng mức nắm vững. Chia sẻ lý do để phụ huynh cùng em điều chỉnh kế hoạch.</p><label htmlFor="skip-learning-reason">Lý do bỏ qua (ít nhất 5 ký tự)</label><Input.TextArea id="skip-learning-reason" value={skipReason} onChange={event => setSkipReason(event.target.value)} maxLength={300} autoSize={{ minRows: 3, maxRows: 5 }} placeholder="Ví dụ: Hôm nay em không khỏe và cần nghỉ ngơi…" style={{ marginTop: 10 }} /></Modal>
    <TaskFeedbackModal task={selectedTask} open={!!selectedTask} loading={complete.isPending} onClose={() => { if (!complete.isPending) setSelectedTask(null); }} onSubmit={async feedback => { if (selectedTask) await complete.mutateAsync({ task: selectedTask, feedback }); setSelectedTask(null); }} />
  </div>;
}
