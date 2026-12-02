import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Empty, Form, Input, InputNumber, Popconfirm, Space, Spin, Tabs, Tag, Typography } from "antd";
import { Modal } from "@/components/ui/Modal";
import { DataList as List } from "@/components/ui/DataList";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { isAxiosError } from "axios";
import { studentsApi } from "@/features/students/api/studentsApi";
import { plannerInputsApi, type PlanSummary, type PlannerSettings, type ScheduleKind } from "@/features/students/api/plannerInputsApi";
import { SchedulePanel } from "@/features/students/components/SchedulePanel";
import { MasterScheduleView } from "@/features/students/components/MasterScheduleView";
import { scheduleLabels } from "@/features/students/utils/schedules";
import { GoalsPanel } from "@/features/students/components/GoalsPanel";
import { SubjectsPanel } from "@/features/students/components/SubjectsPanel";
import { RescheduleTaskModal } from "@/features/students/components/RescheduleTaskModal";
import type { GeneratedTask } from "@/features/students/api/plannerInputsApi";
import { PageHeader } from "@/components/ui/PageHeader";
import { LoadingState } from "@/components/ui/LoadingState";
import { SessionCard } from "@/components/ui/SessionCard";
import { ArrowLeftOutlined, ArrowRightOutlined, CalendarOutlined, CheckCircleOutlined, ClockCircleOutlined, ReadOutlined } from "@ant-design/icons";
import { StatCard } from "@/components/common/StatCard";
import { formatInTimezone, formatDateKey } from "@/features/students/utils/week";
import { useStudyWeek, validWeek } from "@/features/students/utils/useStudyWeek";
import { learningApi } from "@/features/learning/api/learningApi";

const hoursLabel = (minutes: number) => `${(minutes / 60).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} giờ`;
const setupSteps = [
  { key: "subjects", number: "01", title: "Môn học", description: "Chọn môn cần tập trung" },
  { key: "goals", number: "02", title: "Mục tiêu", description: "Đặt mục tiêu vừa sức" },
  { key: "schedule", number: "03", title: "Lịch & thời gian", description: "Nhập lịch sinh hoạt trong tuần" },
  { key: "settings", number: "04", title: "Giới hạn học", description: "Tùy chỉnh nhịp học phù hợp" },
  { key: "preview", number: "05", title: "Xem trước", description: "Kiểm tra rồi tạo kế hoạch" },
];
const scheduleStepKinds: ScheduleKind[] = ["school-schedule", "extra-classes", "availability", "blocked-times"];
const scheduleStepDescriptions: Record<ScheduleKind, string> = {
  "school-schedule": "Thêm thời khóa biểu ở trường để kế hoạch không xếp giờ tự học trùng với giờ lên lớp.",
  "extra-classes": "Ghi lại các buổi học thêm để tránh trùng lịch và phân bổ thời gian theo từng môn.",
  availability: "Chọn những khoảng thời gian con có thể tự học trong tuần.",
  "blocked-times": "Đánh dấu giờ ăn, ngủ, nghỉ và các việc cố định khác để giữ nhịp học cân bằng.",
};
const shortfallDescriptions = {
  INSUFFICIENT_TIME: "Giờ rảnh còn lại không đủ. Hãy thêm thời gian có thể học hoặc giảm mục tiêu tuần.",
  NO_ELIGIBLE_TOPICS: "Các Topic đủ điều kiện trong tuần đã được xếp hết. Hãy kiểm tra môn học và nội dung chương trình.",
  MINIMUM_SESSION: "Phần giờ còn lại ngắn hơn thời lượng phiên tối thiểu hoặc không khớp với các khung giờ còn trống.",
  INSUFFICIENT_STUDY_CAPACITY: "Chưa đủ sức chứa trong giới hạn số phiên, thời lượng và khoảng nghỉ. Thêm giờ rảnh hoặc giảm mục tiêu tuần; hệ thống không dồn nhiều bài cùng môn vào một tối.",
  LEARNING_CONTENT_UNAVAILABLE: "Một số chủ đề chưa có nội dung học đủ điều kiện. Chọn môn có bài học hoặc bổ sung nội dung trước khi tạo phiên.",
};
function SettingsPanel({ studentId }: { studentId: string }) {
  const { message } = App.useApp();
  const client = useQueryClient();
  const [form] = Form.useForm<PlannerSettings>();
  const settings = useQuery({queryKey:["settings",studentId],queryFn:() => plannerInputsApi.settings(studentId)});
  const learningStatus = useQuery({ queryKey: ["learning-status"], queryFn: learningApi.status, staleTime: 60_000, retry: false });
  useEffect(() => {if(settings.data) form.setFieldsValue({ max_daily_sessions: 3, max_new_units_per_subject_per_day: 1, ...settings.data });},[settings.data,form]);
  const save = useMutation({mutationFn:(value:PlannerSettings) => plannerInputsApi.saveSettings(studentId,value),onSuccess:async () => {await Promise.all([client.invalidateQueries({queryKey:["settings",studentId]}),client.invalidateQueries({queryKey:["slot-preview",studentId]})]);message.success("Đã lưu giới hạn học");},onError:() => message.error("Không lưu được giới hạn học. Kiểm tra thời lượng phiên và các giới hạn.")});
  if(settings.isLoading) return <LoadingState />;
  if(settings.isError) return <Alert type="error" showIcon title="Không tải được thiết lập" action={<Button onClick={() => void settings.refetch()}>Thử lại</Button>} />;
  return <div className="page-stack"><div><h2 style={{fontSize:18,fontWeight:600,marginBottom:8}}>Giờ ngủ và giới hạn học</h2><p className="panel-intro">Dành đủ thời gian cho giấc ngủ và chia việc học thành các phiên vừa sức. Các giới hạn áp dụng khi tạo hoặc tái tạo kế hoạch.</p></div>
    <Form form={form} layout="vertical" onFinish={value => save.mutate(value)}>
      <div className="equal-columns"><div className="soft-panel"><span className="section-label">01 · GIẤC NGỦ</span><p className="muted" style={{fontSize:12,margin:"10px 0 18px"}}>Không xếp phiên học vào khoảng ngủ, kể cả qua nửa đêm.</p><div className="equal-columns"><Form.Item name="sleep_start" label="Bắt đầu ngủ" rules={[{required:true}]}><Input type="time" /></Form.Item><Form.Item name="sleep_end" label="Thức dậy" dependencies={["sleep_start"]} rules={[{required:true},{validator:(_,value) => !value || value !== form.getFieldValue("sleep_start") ? Promise.resolve() : Promise.reject(new Error("Giờ ngủ và thức dậy phải khác nhau"))}]}><Input type="time" /></Form.Item></div></div>
        <div className="soft-panel"><span className="section-label">02 · THỜI GIAN MỖI NGÀY</span><p className="muted" style={{fontSize:12,margin:"10px 0 18px"}}>Tổng thời lượng tự học tối đa trong một ngày, không tính giờ ở trường và học thêm.</p><Form.Item name="max_daily_minutes" label="Tối đa phút/ngày" rules={[{required:true}]}><InputNumber min={15} max={480} precision={0} style={{width:"100%"}} /></Form.Item></div></div>
      <div className="soft-panel" style={{margin:"20px 0"}}><span className="section-label">03 · NHỊP HỌC VÀ KHOẢNG NGHỈ</span><div className="settings-fields" style={{marginTop:20}}>
        <Form.Item name="session_minutes" label="Phút/phiên" dependencies={["max_daily_minutes","max_continuous_minutes","minimum_session_minutes"]} rules={[{required:true},{validator:(_,value) => value == null || value >= form.getFieldValue("minimum_session_minutes") && value <= Math.min(form.getFieldValue("max_daily_minutes"),form.getFieldValue("max_continuous_minutes")) ? Promise.resolve() : Promise.reject(new Error("Phiên phải nằm trong giới hạn ngày, liên tục và tối thiểu"))}]}><InputNumber min={15} max={120} precision={0} style={{width:"100%"}} /></Form.Item>
        <Form.Item name="break_minutes" label="Phút nghỉ giữa phiên" rules={[{required:true},{type:"number",min:learningStatus.data?.enabled ? 10 : 0,message:"Cần ít nhất 10 phút nghỉ giữa các phiên học tương tác"}]}><InputNumber min={learningStatus.data?.enabled ? 10 : 0} max={60} precision={0} style={{width:"100%"}} /></Form.Item>
        <Form.Item name="max_continuous_minutes" label="Tối đa học liên tục" rules={[{required:true}]}><InputNumber min={15} max={240} precision={0} style={{width:"100%"}} /></Form.Item>
        <Form.Item name="minimum_session_minutes" label="Phiên tối thiểu" rules={[{required:true}]}><InputNumber min={10} max={60} precision={0} style={{width:"100%"}} /></Form.Item>
        <Form.Item name="max_daily_sessions" label="Tối đa phiên/ngày" rules={[{required:true}]} extra="Mặc định 3 phiên để giữ nhịp học vừa sức."><InputNumber min={1} max={8} precision={0} style={{width:"100%"}} /></Form.Item>
        <Form.Item name="max_new_units_per_subject_per_day" label="Tối đa bài mới/môn/ngày" rules={[{required:true}]} extra="Phiên ôn ngắn có thể được xếp riêng."><InputNumber min={1} max={3} precision={0} style={{width:"100%"}} /></Form.Item>
      </div><p className="muted" style={{fontSize:12,marginBottom:0}}>Khung còn lại ngắn hơn phiên tối thiểu sẽ không được xếp. Thời lượng một phiên phải nằm trong giới hạn ngày và giới hạn học liên tục.</p></div>
      <Button type="primary" htmlType="submit" loading={save.isPending}>Lưu giới hạn</Button>
    </Form>
  </div>;
}

function PreviewPanel({ studentId, timezone }: { studentId: string; timezone: string }) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const { week, setWeek } = useStudyWeek(timezone);
  const [draftWeek, setDraftWeek] = useState<string | null>(null);
  const weekStart = draftWeek ?? week;
  const validMonday = validWeek(weekStart);
  const preview = useQuery({ queryKey: ["slot-preview", studentId, weekStart],
    queryFn: () => plannerInputsApi.preview(studentId, weekStart), enabled: validMonday, retry: false });
  const planKey = ["generated-plan", studentId, weekStart];
  const regenerationKey = useRef<string | null>(null);
  const [movingTask, setMovingTask] = useState<GeneratedTask | null>(null);
  const [archiveConfirmationReady, setArchiveConfirmationReady] = useState(false);
  const currentPlan = useQuery({ queryKey: planKey,
    queryFn: () => plannerInputsApi.currentPlan(studentId, weekStart), enabled: validMonday, retry: false });
  const refreshPlanReads = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["plans", studentId] }),
    queryClient.invalidateQueries({ queryKey: ["slot-preview", studentId] }),
    queryClient.invalidateQueries({ queryKey: ["student-tasks", studentId] }),
    queryClient.invalidateQueries({ queryKey: ["student-plan", studentId] }),
    queryClient.invalidateQueries({ queryKey: ["student-plan-history", studentId] }),
    queryClient.invalidateQueries({ queryKey: ["parent-dashboard"] }),
    queryClient.invalidateQueries({ queryKey: ["student-dashboard"] }),
  ]);
  const generate = useMutation({
    mutationFn: () => plannerInputsApi.generate(studentId, weekStart),
    onSuccess: async (plan) => {
      queryClient.setQueryData(["generated-plan", studentId, plan.week_start], plan);
      await refreshPlanReads();
      message.success(`Đã tạo ${plan.tasks.length} phiên học`);
    },
    onError: () => { void queryClient.invalidateQueries({ queryKey: planKey }); },
  });
  const regenerate = useMutation({
    mutationFn: (key: string) => plannerInputsApi.regenerate(studentId, weekStart, key),
    onSuccess: async (plan) => {
      regenerationKey.current = null;
      queryClient.setQueryData(["generated-plan", studentId, plan.week_start], plan);
      await refreshPlanReads();
      message.success(`Đã tái tạo ${plan.tasks.filter((task) => task.status === "pending").length} phiên chưa bắt đầu`);
    },
    onError: (error) => {
      if (isAxiosError(error) && error.response?.status === 409) regenerationKey.current = null;
      void queryClient.invalidateQueries({ queryKey: planKey });
    },
  });
  const archive = useMutation({
    mutationFn: (id: string) => plannerInputsApi.archivePlan(id),
    onSuccess: async () => {
      queryClient.setQueryData(planKey, null);
      await refreshPlanReads();
      message.success("Đã lưu trữ kế hoạch; kết quả học vẫn được giữ");
    },
    onError: (error) => message.error(isAxiosError(error) && error.response?.data?.detail === "plan_has_in_progress_tasks"
      ? "Học sinh còn phiên đang học. Hãy hoàn thành hoặc bỏ qua phiên đó trước."
      : "Không lưu trữ được kế hoạch; hãy tải lại rồi thử lại."),
  });
  const changeWeek = (next: string) => {
    if (validWeek(next)) { setWeek(next); setDraftWeek(null); }
    else setDraftWeek(next);
    generate.reset();
    regenerate.reset();
    archive.reset();
    regenerationKey.current = null;
  };
  const previewDetail = isAxiosError(preview.error)
    ? (preview.error.response?.data as { detail?: { code?: string; subjects?: string[]; missing_fields?: string[] } } | undefined)?.detail
    : undefined;
  const previewCode = previewDetail?.code;
  const previewTitle = previewCode === "PLANNER_INPUT_INCOMPLETE"
    ? "Cần bổ sung dữ liệu lập kế hoạch"
    : previewCode === "CURRICULUM_INCOMPLETE"
      ? "Một số môn chưa có Topic phù hợp"
      : previewCode === "SUBJECT_OUT_OF_SCOPE"
        ? "Có môn ngoài phạm vi bản này"
        : previewCode === "GOAL_HOURS_CONFLICT"
          ? "Mục tiêu giờ học đang mâu thuẫn" : "Không tải được giờ học";
  const previewDescription = previewCode === "PLANNER_INPUT_INCOMPLETE"
    ? `Thiếu: ${(previewDetail?.missing_fields ?? []).map((field) => field === "subjects" ? "môn học" : field === "availability" ? "thời gian có thể học" : field).join(", ")}.`
    : previewCode === "CURRICULUM_INCOMPLETE"
      ? `Chưa có Topic cho: ${(previewDetail?.subjects ?? []).join(", ")}. Hãy bỏ môn chưa hỗ trợ.`
      : previewCode === "SUBJECT_OUT_OF_SCOPE"
        ? `Hãy bỏ lựa chọn cũ: ${(previewDetail?.subjects ?? []).join(", ")}. Bản này chỉ hỗ trợ Tiếng Anh ở Ngoại ngữ 1.`
        : previewCode === "GOAL_HOURS_CONFLICT"
          ? "Tổng giờ mục tiêu theo từng môn vượt mục tiêu chung. Hãy sửa trong tab Mục tiêu học tập."
          : "Vui lòng thử lại sau.";
  const generationDetail = isAxiosError(generate.error)
    ? (generate.error.response?.data as { detail?: string | { code?: string; subjects?: string[]; missing_fields?: string[]; message?: string } } | undefined)?.detail
    : undefined;
  const generationCode = typeof generationDetail === "object" ? generationDetail?.code : generationDetail;
  const generationMessage = generationCode === "CURRICULUM_INCOMPLETE"
    ? "Một số môn đã chọn chưa có Topic phù hợp"
    : generationCode === "SUBJECT_OUT_OF_SCOPE"
      ? "Có môn ngoài phạm vi bản này"
    : generationCode === "GOAL_HOURS_CONFLICT"
      ? "Mục tiêu giờ học đang mâu thuẫn"
    : generationCode === "WEEKLY_TARGET_REACHED"
      ? "Mục tiêu giờ học tuần đã đạt"
    : generationCode === "PLANNER_INPUT_INCOMPLETE"
      ? "Cần bổ sung dữ liệu trước khi tạo kế hoạch"
      : generationCode === "NO_VALID_SLOTS"
        ? "Không có phiên học hợp lệ để tạo kế hoạch"
        : generationCode === "NO_TOPICS_PENDING"
          ? "Không có Topic cần học hoặc ôn trong tuần này"
        : generationCode === "active_plan_exists"
          ? "Đã có kế hoạch đang hoạt động trong tuần này"
          : generate.isError ? "Không tạo được kế hoạch tuần" : "";
  const generationDescription = generationCode === "CURRICULUM_INCOMPLETE" && typeof generationDetail === "object"
    ? `Chưa có Topic cho: ${(generationDetail.subjects ?? []).join(", ")}. Hãy chọn môn có nội dung hoặc chờ bổ sung dữ liệu.`
    : generationCode === "SUBJECT_OUT_OF_SCOPE" && typeof generationDetail === "object"
      ? `Hãy bỏ lựa chọn cũ: ${(generationDetail.subjects ?? []).join(", ")}. Bản này chỉ hỗ trợ Tiếng Anh ở Ngoại ngữ 1.`
    : generationCode === "GOAL_HOURS_CONFLICT"
      ? "Tổng giờ mục tiêu theo từng môn đang lớn hơn mục tiêu chung. Hãy tăng mục tiêu chung hoặc giảm giờ của từng môn."
    : generationCode === "WEEKLY_TARGET_REACHED"
      ? "Các phiên đã giữ lại đủ mục tiêu tuần. Bạn có thể xem kế hoạch hiện tại."
    : generationCode === "PLANNER_INPUT_INCOMPLETE" && typeof generationDetail === "object"
      ? `Thiếu: ${(generationDetail.missing_fields ?? []).join(", ")}.`
      : generationCode === "NO_VALID_SLOTS" && typeof generationDetail === "object"
        ? generationDetail.message ?? "Kiểm tra lại giờ rảnh và giới hạn phiên học."
        : generationCode === "NO_TOPICS_PENDING" && typeof generationDetail === "object"
          ? generationDetail.message ?? "Các Topic đã đạt mastery mục tiêu và chưa đến hạn ôn."
        : generationCode === "active_plan_exists"
          ? "Hãy xem hoặc hoàn tất kế hoạch hiện tại trước khi tạo kế hoạch khác cho cùng tuần."
          : "Vui lòng kiểm tra dữ liệu đầu vào rồi thử lại.";
  const regenerateDetail = isAxiosError(regenerate.error)
    ? (regenerate.error.response?.data as { detail?: string } | undefined)?.detail
    : undefined;
  const regenerateMessage = regenerateDetail === "generation_conflict" || regenerateDetail === "plan_not_current" || regenerateDetail === "planner_inputs_changed"
    ? "Kế hoạch đã được cập nhật ở nơi khác. Tải lại để xem phiên bản mới nhất."
    : regenerateDetail === "NO_TOPICS_PENDING"
      ? "Không còn chủ đề cần học hoặc ôn trong tuần này"
      : regenerate.isError ? "Không tái tạo được các phiên chưa bắt đầu" : "";
  const busy = generate.isPending || regenerate.isPending || archive.isPending;
  const time = (value: string) => formatInTimezone(value, timezone, {hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  return <Card title="Xem trước giờ học có thể xếp">
    <Space wrap style={{ marginBottom: 16 }}>
      <Input type="date" style={{width:190}} disabled={busy} value={weekStart} onChange={(event) => changeWeek(event.target.value)} aria-label="Ngày thứ Hai đầu tuần" />
      <Button disabled={busy || !validMonday} onClick={() => changeWeek(dayjs(weekStart).subtract(7, "day").format("YYYY-MM-DD"))}>Tuần trước</Button>
      <Button disabled={busy || !validMonday} onClick={() => changeWeek(dayjs(weekStart).add(7, "day").format("YYYY-MM-DD"))}>Tuần sau</Button>
    </Space>
    {!validMonday ? <Alert type="warning" title="Chọn ngày Thứ Hai đầu tuần" /> : null}
    {preview.isLoading ? <LoadingState compact /> : null}
    {preview.isError ? <Alert type="warning" title={previewTitle} description={previewDescription} action={<Button onClick={() => void preview.refetch()}>Thử lại</Button>} /> : null}
    {currentPlan.isError ? <Alert type="warning" title="Không tải được kế hoạch đã lưu" action={<Button onClick={() => void currentPlan.refetch()}>Thử lại</Button>} /> : null}
    {preview.data ? <>
      <Typography.Paragraph><strong>Mục tiêu {hoursLabel(preview.data.weekly_target_minutes)}</strong> · Theo nội dung và giới hạn hiện tại, kế hoạch dự kiến đạt {hoursLabel(preview.data.weekly_capacity_minutes)}, tính cả các phiên đã có. Còn {preview.data.total_slots} phiên có thể xếp ({hoursLabel(preview.data.total_minutes)}), múi giờ {preview.data.timezone}. {preview.data.goal_source === "default" ? "Chưa có mục tiêu giờ/tuần: hệ thống dùng mặc định 5 giờ." : null}</Typography.Paragraph>
      <Typography.Paragraph type="secondary">Giờ rảnh lý thuyết: {hoursLabel(preview.data.theoretical_minutes)}. Các mốc dưới đây dùng cùng bộ phân bổ với tạo kế hoạch, chưa gọi Gemini và chưa lưu lịch.</Typography.Paragraph>
      {preview.data.subject_goals.length ? <Typography.Paragraph type="secondary">Mục tiêu theo môn: {preview.data.subject_goals.map((goal) => `${goal.subject_name} ${hoursLabel(goal.target_minutes)}`).join(" · ")}.</Typography.Paragraph> : null}
      {preview.data.weekly_shortfall_minutes > 0 ? <Alert style={{ marginBottom: 12 }} type="warning" title={`Thiếu ít nhất ${hoursLabel(preview.data.weekly_shortfall_minutes)} so với mục tiêu tuần`} description="Khả năng xếp còn phụ thuộc thời lượng bài, giới hạn phiên và kiến thức tiên quyết. Xem lại giới hạn hoặc học các bài nền trước khi tăng mục tiêu." /> : null}
      {preview.data.status === "no_valid_slots" ? <Alert type="info" title="Không có phiên học hợp lệ trong tuần này" description="Kiểm tra giờ rảnh, giờ học, giờ nghỉ và giới hạn phiên." /> : null}
      <div className="stats-grid" style={{margin:"20px 0"}}><StatCard title="Mục tiêu tuần" value={preview.data.weekly_target_minutes} suffix="phút" icon={<ReadOutlined />} /><StatCard title="Dự kiến xếp được" value={preview.data.weekly_capacity_minutes} suffix="phút" icon={<ClockCircleOutlined />} tone="blue" subtitle="Tính cả phiên đã có" /><StatCard title="Phiên có thể xếp" value={preview.data.total_slots} suffix="phiên" icon={<CalendarOutlined />} tone="peach" /><StatCard title="Phần chắc chắn thiếu" value={preview.data.weekly_shortfall_minutes} suffix="phút" icon={<CheckCircleOutlined />} tone="lavender" subtitle="Theo nội dung và giới hạn hiện tại" /></div>
      <div className="equal-columns" style={{marginBottom:24}}>{preview.data.days.filter(day => day.free_windows.length > 0).map(day => <div className="soft-panel" key={day.date}><strong style={{fontSize:13}}>{formatDateKey(day.date,{weekday:"long",day:"2-digit",month:"2-digit"})}</strong><p className="muted" style={{fontSize:12,margin:"8px 0"}}>Giờ rảnh: {day.free_windows.map(window => `${time(window.start)}–${time(window.end)}`).join(", ")}</p><div className="inline-meta">{day.slots.length ? day.slots.map(slot => <Tag key={slot.start}>{time(slot.start)}–{time(slot.end)}</Tag>) : <span>Chưa có bài đủ điều kiện trong khoảng này</span>}</div></div>)}</div>
      <Button type="primary" disabled={preview.data.status !== "ready" || currentPlan.isLoading || !!currentPlan.data}
        loading={generate.isPending} onClick={() => generate.mutate()}>
        {currentPlan.data ? "Đã có kế hoạch tuần đã chọn" : "Tạo kế hoạch tuần"}
      </Button>
    </> : null}
    {generate.isError ? <Alert style={{ marginTop: 16 }} type="error" title={generationMessage} description={generationDescription} /> : null}
    {regenerate.isError ? <Alert style={{ marginTop: 16 }} type="error" title={regenerateMessage} description="Các phiên đang học và đã hoàn thành được giữ nguyên. Hãy tải lại kế hoạch nếu có cập nhật đồng thời." /> : null}
    {currentPlan.data ? <Card style={{ marginTop: 16 }} size="small" title={`Kế hoạch tuần · ${currentPlan.data.tasks.filter((task) => ["pending", "in_progress", "completed"].includes(task.status)).length} phiên · ${currentPlan.data.total_minutes} phút`}>
      <p className="panel-intro">Các phiên đã được kiểm tra theo lịch trống và giới hạn học. Mỗi phiên gắn với một chủ đề trong chương trình đã chọn.</p>
      {currentPlan.data.goal_summary ? <>
        <Typography.Paragraph><strong>Lúc tạo kế hoạch đã xếp {hoursLabel(currentPlan.data.goal_summary.scheduled_minutes)} / mục tiêu {hoursLabel(currentPlan.data.goal_summary.target_minutes)}</strong> trong tuần. Tổng phút ở tiêu đề cập nhật khi học sinh bỏ qua phiên.</Typography.Paragraph>
        {currentPlan.data.goal_summary.shortfall_minutes > 0 ? <Alert style={{ marginBottom: 12 }} type="info" title={`Chưa xếp được ${hoursLabel(currentPlan.data.goal_summary.shortfall_minutes)}`} description={currentPlan.data.goal_summary.shortfall_reason ? shortfallDescriptions[currentPlan.data.goal_summary.shortfall_reason] : "Hãy xem lại lịch và môn học."} /> : null}
        {currentPlan.data.goal_summary.subjects.length ? <Typography.Paragraph type="secondary">{currentPlan.data.goal_summary.subjects.map((goal) => `${goal.subject_name}: ${hoursLabel(goal.scheduled_minutes)}/${hoursLabel(goal.target_minutes)}${goal.shortfall_minutes ? ` (thiếu ${hoursLabel(goal.shortfall_minutes)})` : ""}`).join(" · ")}</Typography.Paragraph> : null}
      </> : null}
      {currentPlan.data.tasks.some((task) => task.status === "pending") ? <div style={{ marginBottom: 12 }}>
        <Popconfirm title="Tái tạo các phiên chưa bắt đầu?" description="Phiên đang học và đã hoàn thành sẽ được giữ nguyên." onConfirm={() => {
          regenerationKey.current ??= crypto.randomUUID();
          regenerate.mutate(regenerationKey.current);
        }} okText="Tái tạo" cancelText="Hủy">
          <Button loading={regenerate.isPending}>Tái tạo phiên chưa bắt đầu</Button>
        </Popconfirm>
      </div> : null}
      <Popconfirm title="Lưu trữ kế hoạch tuần này?" description="Các phiên chưa bắt đầu sẽ dừng. Kết quả đã hoàn thành và tiến độ được giữ để xem lại. Sau đó bạn có thể đổi nhánh hoặc tạo kế hoạch mới."
        styles={{ root: { width: 360, maxWidth: "calc(100vw - 32px)" } }} onOpenChange={() => setArchiveConfirmationReady(false)} afterOpenChange={setArchiveConfirmationReady}
        okButtonProps={{ disabled: !archiveConfirmationReady }}
        okText="Lưu trữ" cancelText="Hủy" onConfirm={() => archive.mutate(currentPlan.data!.id)}>
        <Button style={{ marginBottom: 12 }} loading={archive.isPending} disabled={generate.isPending || regenerate.isPending}>Lưu trữ kế hoạch</Button>
      </Popconfirm>
      <div className="page-stack" style={{gap:12}}>{currentPlan.data.tasks.map(task => <SessionCard key={task.id} timezone={timezone} showDate action={["pending", "missed"].includes(task.status) && currentPlan.data!.week_end >= dayjs().tz(timezone).format("YYYY-MM-DD") ? <Button size="small" disabled={busy} onClick={() => setMovingTask(task)}>Dời phiên</Button> : undefined} task={{id:task.id,subject:task.subject_name,title:task.learning_unit_title ?? task.topic_title,start:task.start,end:task.end,minutes:task.planned_minutes,status:task.status,method:task.method,description:task.description || task.learning_objective,aiReason:task.ai_reason,aiStatus:task.ai_status}} />)}</div>
    </Card> : null}
    {movingTask && currentPlan.data && <RescheduleTaskModal key={movingTask.id} task={movingTask} timezone={timezone} weekStart={currentPlan.data.week_start} weekEnd={currentPlan.data.week_end} onClose={() => setMovingTask(null)} onSaved={async () => { await queryClient.invalidateQueries({ queryKey: planKey }); await refreshPlanReads(); }} />}
    <PlanHistory studentId={studentId} timezone={timezone} />
  </Card>;
}

function PlanHistory({ studentId, timezone }: { studentId: string; timezone: string }) {
  const navigate = useNavigate();
  const [offset, setOffset] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState<PlanSummary | null>(null);
  const [historyDialogReady, setHistoryDialogReady] = useState(false);
  const history = useQuery({ queryKey: ["plans", studentId, offset],
    queryFn: () => plannerInputsApi.plans(studentId, 20, offset) });
  const detail = useQuery({ queryKey: ["plan-history-detail", selectedPlan?.id],
    queryFn: () => plannerInputsApi.plan(selectedPlan!.id), enabled: !!selectedPlan,
    staleTime: 0 });
  const planLabels = { draft: "Bản nháp", active: "Đang dùng", completed: "Đã hoàn tất", archived: "Đã lưu trữ" };
  const taskLabels = { pending: "Chưa bắt đầu", in_progress: "Đang học", completed: "Đã hoàn thành",
    skipped: "Đã bỏ qua", missed: "Đã lỡ", rescheduled: "Đã dừng hoặc dời lịch" };
  return <Card size="small" title="Lịch sử kế hoạch" style={{ marginTop: 16 }}>
    <Typography.Paragraph type="secondary">Xem lại phiên học và kết quả của các kế hoạch cũ, kể cả sau khi lưu trữ hoặc đổi lớp.</Typography.Paragraph>
    {history.isLoading ? <Spin /> : null}
    {history.isError ? <Alert type="error" title="Không tải được lịch sử kế hoạch" action={<Button onClick={() => void history.refetch()}>Thử lại</Button>} /> : null}
    {history.data?.length === 0 ? <Empty description="Chưa có kế hoạch trong trang này" /> : null}
    <List dataSource={history.data ?? []} renderItem={(plan) => <List.Item actions={[
      <Button key="view" onClick={() => { setHistoryDialogReady(false); setSelectedPlan(plan); }}>Xem kế hoạch</Button>,
      <Button key="report" onClick={() => navigate(`/parent/monitor?student=${studentId}&week=${plan.week_start}`)}>Báo cáo tuần</Button>,
    ]}>
      <Space orientation="vertical">
        <Typography.Text strong>Tuần {dayjs(plan.week_start).format("DD/MM/YYYY")}–{dayjs(plan.week_end).format("DD/MM/YYYY")}</Typography.Text>
        <Space wrap><Tag>{planLabels[plan.status]}</Tag><Typography.Text type="secondary">{plan.task_count} phiên · {plan.total_minutes} phút</Typography.Text></Space>
      </Space>
    </List.Item>} />
    <Space wrap>
      <Button disabled={offset === 0 || history.isFetching} onClick={() => setOffset(Math.max(0, offset - 20))}>Trang trước</Button>
      <Button disabled={history.data?.length !== 20 || history.isFetching} onClick={() => setOffset(offset + 20)}>Trang sau</Button>
    </Space>
    <Modal title="Chi tiết kế hoạch đã lưu" open={!!selectedPlan} onCancel={() => setSelectedPlan(null)} footer={null} width={720}
      afterOpenChange={setHistoryDialogReady} wrapProps={{ "aria-busy": !historyDialogReady || detail.isFetching }} closable={{ disabled: !historyDialogReady }} destroyOnHidden>
      {selectedPlan ? <Typography.Paragraph>Tuần {dayjs(selectedPlan.week_start).format("DD/MM/YYYY")} · {planLabels[selectedPlan.status]}</Typography.Paragraph> : null}
      {detail.isLoading ? <Spin /> : null}
      {detail.isError ? <Alert type="error" title="Không tải được chi tiết kế hoạch" action={<Button onClick={() => void detail.refetch()}>Thử lại</Button>} /> : null}
      <List dataSource={detail.data?.tasks ?? []} renderItem={(task) => <List.Item>
        <Space orientation="vertical">
          <Typography.Text strong>{task.subject_name}: {task.learning_unit_title ?? task.topic_title}</Typography.Text>
          <Typography.Text>{formatInTimezone(task.start, timezone, {day:"2-digit",month:"2-digit",year:"numeric"})} · {formatInTimezone(task.start, timezone, {hour:"2-digit",minute:"2-digit",hourCycle:"h23"})}–{formatInTimezone(task.end, timezone, {hour:"2-digit",minute:"2-digit",hourCycle:"h23"})} · {task.planned_minutes} phút</Typography.Text>
          <Tag color={task.status === "completed" ? "green" : undefined}>{taskLabels[task.status]}</Tag>
        </Space>
      </List.Item>} />
    </Modal>
  </Card>;
}

export default function StudentSetupPage() {
  const { studentId } = useParams<{studentId:string}>();
  const navigate = useNavigate();
  const [params,setParams] = useSearchParams();
  const setupShellRef = useRef<HTMLDivElement>(null);
  const tabs = ["subjects","goals","schedule","settings","preview"];
  const activeTab = tabs.includes(params.get("tab") ?? "") ? params.get("tab")! : "subjects";
  const scrollToSetupContent = () => {
    window.requestAnimationFrame(() => setupShellRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    }));
  };
  const setActiveTab = (value:string) => {
    const next = new URLSearchParams(params);
    next.set("tab",value);
    setParams(next,{replace:true});
    scrollToSetupContent();
  };
  const [activeSchedule, setActiveScheduleState] = useState<ScheduleKind | "overview">("school-schedule");
  const setActiveSchedule = (value: ScheduleKind | "overview") => {
    setActiveScheduleState(value);
    scrollToSetupContent();
  };
  const activeStepIndex = setupSteps.findIndex(step => step.key === activeTab);
  const scheduleStepIndex = activeSchedule === "overview" ? -1 : scheduleStepKinds.indexOf(activeSchedule);
  const students = useQuery({queryKey:["students"],queryFn:studentsApi.list});
  const student = students.data?.find(item => item.id === studentId);
  if(!studentId) return <Alert type="error" showIcon title="Thiếu mã học sinh" />;
  if(students.isLoading) return <LoadingState />;
  if(students.isError) return <Alert type="error" showIcon title="Không tải được học sinh" action={<Button onClick={() => void students.refetch()}>Thử lại</Button>} />;
  if(!student || !student.grade) return <Alert type="error" showIcon title="Không tìm thấy hồ sơ học sinh" action={<Button onClick={() => navigate("/parent/dashboard")}>Về hồ sơ học sinh</Button>} />;
  const renderStepNavigation = (previousTab: string | null, nextTab: string | null) => (
    <div className="setup-flow-footer">
      <p className="setup-flow-hint">
        {activeTab === "settings"
          ? "Có thể giữ thiết lập mặc định và điều chỉnh lại bất cứ lúc nào."
          : "Bạn có thể quay lại chỉnh sửa bất cứ lúc nào."}
      </p>
      <div className="setup-flow-actions">
        {previousTab && <Button onClick={() => setActiveTab(previousTab)}><ArrowLeftOutlined /> Quay lại</Button>}
        {nextTab && (
          <Button type="primary" onClick={() => setActiveTab(nextTab)}>
            Tiếp theo: {setupSteps.find(step => step.key === nextTab)?.title ?? "Xem trước"} <ArrowRightOutlined />
          </Button>
        )}
      </div>
    </div>
  );
  const renderScheduleNavigation = () => {
    const previousKind = scheduleStepIndex > 0 ? scheduleStepKinds[scheduleStepIndex - 1] : null;
    const nextKind = scheduleStepIndex < scheduleStepKinds.length - 1
      ? scheduleStepKinds[scheduleStepIndex + 1]
      : null;
    return (
      <div className="setup-flow-footer">
        <p className="setup-flow-hint">Bạn có thể quay lại chỉnh sửa hoặc bổ sung lịch sau.</p>
        <div className="setup-flow-actions">
          <Button onClick={() => previousKind ? setActiveSchedule(previousKind) : setActiveTab("goals")}>
            <ArrowLeftOutlined /> Quay lại: {previousKind ? scheduleLabels[previousKind] : "Mục tiêu"}
          </Button>
          <Button type="primary" onClick={() => nextKind ? setActiveSchedule(nextKind) : setActiveTab("settings")}>
            Tiếp theo: {nextKind ? scheduleLabels[nextKind] : setupSteps[3].title} <ArrowRightOutlined />
          </Button>
        </div>
      </div>
    );
  };
  return <div className="page-stack">
    <div><Button type="text" onClick={() => navigate("/parent/dashboard")} style={{paddingInline:0}}>← Hồ sơ học sinh</Button></div>
    <PageHeader eyebrow={`THIẾT LẬP CÁ NHÂN · LỚP ${student.grade}`} title={`Thiết lập kế hoạch cho ${student.full_name}`} description="Chọn môn, sắp xếp nhịp sinh hoạt và kiểm tra lịch trước khi tạo kế hoạch."
      action={<Button type="primary" icon={<CalendarOutlined />} onClick={() => setActiveTab("preview")}>Xem trước kế hoạch</Button>} />
    <div className="setup-progress-heading">
      <strong>Bước {activeStepIndex + 1} / {setupSteps.length}</strong>
      <span>{activeTab === "settings" ? "Tùy chỉnh thêm · Không bắt buộc" : setupSteps[activeStepIndex]?.description}</span>
    </div>
    <div className="setup-steps" aria-label="Các bước thiết lập kế hoạch">
      {setupSteps.map((step, index) => (
        <button
          type="button"
          className={`setup-step${index === activeStepIndex ? " is-active" : ""}`}
          key={step.key}
          aria-current={index === activeStepIndex ? "step" : undefined}
          onClick={() => setActiveTab(step.key)}
        >
          <span>{step.number}</span>
          <div><strong>{step.title}</strong><p>{step.description}</p></div>
        </button>
      ))}
    </div>
    <div className="setup-shell" ref={setupShellRef}>
      <Tabs className="setup-tabs" activeKey={activeTab} onChange={setActiveTab} items={[
        {key:"subjects",label:"Môn học",children:<><SubjectsPanel studentId={studentId} grade={student.grade} />{renderStepNavigation(null,"goals")}</>},
        {key:"goals",label:"Mục tiêu",children:<><GoalsPanel studentId={studentId} />{renderStepNavigation("subjects","schedule")}</>},
        {key:"schedule",label:"Lịch và thời gian",children:<>
          <div className="setup-schedule-context" aria-live="polite">
            <div>
              <h2>{activeSchedule === "overview" ? "Tổng quan lịch học" : scheduleLabels[activeSchedule]}</h2>
              <p>{activeSchedule === "overview" ? "Xem các lịch đã nhập trong cùng một tuần." : scheduleStepDescriptions[activeSchedule]}</p>
            </div>
            {activeSchedule === "overview"
              ? <Button type="link" onClick={() => setActiveSchedule("school-schedule")}>Quay lại các bước nhập lịch</Button>
              : <Button type="link" icon={<CalendarOutlined />} onClick={() => setActiveSchedule("overview")}>Xem tổng quan tuần</Button>}
          </div>
          <div className="setup-schedule-progress" aria-label="Các bước nhập lịch">
            {scheduleStepKinds.map((kind, index) => (
              <button
                type="button"
                className={`setup-schedule-step${activeSchedule === kind ? " is-active" : ""}`}
                key={kind}
                aria-current={activeSchedule === kind ? "step" : undefined}
                onClick={() => setActiveSchedule(kind)}
              >
                <span>{index + 1}</span><strong>{scheduleLabels[kind]}</strong>
              </button>
            ))}
          </div>
          {activeSchedule === "overview"
            ? <MasterScheduleView studentId={studentId} onNavigateTab={setActiveSchedule} />
            : <SchedulePanel studentId={studentId} kind={activeSchedule} />}
          {renderScheduleNavigation()}
        </>},
        {key:"settings",label:"Tùy chỉnh giới hạn",children:<><SettingsPanel studentId={studentId} />{renderStepNavigation("schedule","preview")}</>},
        {key:"preview",label:"Xem trước kế hoạch",children:<><PreviewPanel studentId={studentId} timezone={student.timezone} />{renderStepNavigation("schedule",null)}</>},
      ]} />
    </div>
  </div>;
}
