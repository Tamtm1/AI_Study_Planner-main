import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Checkbox, Empty, Form, Input, InputNumber, Popconfirm, Select, Space, Spin, Tabs, Tag, Typography } from "antd";
import { Modal } from "@/components/ui/Modal";
import { DataList as List } from "@/components/ui/DataList";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { isAxiosError } from "axios";
import { studentsApi } from "@/features/students/api/studentsApi";
import { plannerInputsApi, type PlanSummary, type PlannerSettings, type ScheduleKind, type Selection, type SelectionInput, type Subject } from "@/features/students/api/plannerInputsApi";
import { SchedulePanel } from "@/features/students/components/SchedulePanel";
import { MasterScheduleView } from "@/features/students/components/MasterScheduleView";
import { scheduleLabels } from "@/features/students/utils/schedules";
import { GoalsPanel } from "@/features/students/components/GoalsPanel";
import { RescheduleTaskModal } from "@/features/students/components/RescheduleTaskModal";
import type { GeneratedTask } from "@/features/students/api/plannerInputsApi";
import { PageHeader } from "@/components/ui/PageHeader";
import { LoadingState } from "@/components/ui/LoadingState";
import { MobileTabSelect } from "@/components/ui/MobileTabSelect";
import { EmptyState } from "@/components/common/EmptyState";
import { SubjectMark } from "@/components/ui/SubjectBadge";
import { SessionCard } from "@/components/ui/SessionCard";
import { CalendarOutlined, CheckCircleOutlined, ClockCircleOutlined, ReadOutlined } from "@ant-design/icons";
import { StatCard } from "@/components/common/StatCard";
import { formatInTimezone, formatDateKey } from "@/features/students/utils/week";
import { useStudyWeek, validWeek } from "@/features/students/utils/useStudyWeek";
import { learningApi } from "@/features/learning/api/learningApi";

const hoursLabel = (minutes: number) => `${(minutes / 60).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} giờ`;
const shortfallDescriptions = {
  INSUFFICIENT_TIME: "Giờ rảnh còn lại không đủ. Hãy thêm thời gian có thể học hoặc giảm mục tiêu tuần.",
  NO_ELIGIBLE_TOPICS: "Các Topic đủ điều kiện trong tuần đã được xếp hết. Hãy kiểm tra môn học và nội dung chương trình.",
  MINIMUM_SESSION: "Phần giờ còn lại ngắn hơn thời lượng phiên tối thiểu hoặc không khớp với các khung giờ còn trống.",
  INSUFFICIENT_STUDY_CAPACITY: "Chưa đủ sức chứa trong giới hạn số phiên, thời lượng và khoảng nghỉ. Thêm giờ rảnh hoặc giảm mục tiêu tuần; hệ thống không dồn nhiều bài cùng môn vào một tối.",
  LEARNING_CONTENT_UNAVAILABLE: "Một số chủ đề chưa có nội dung học đủ điều kiện. Chọn môn có bài học hoặc bổ sung nội dung trước khi tạo phiên.",
};
const curriculumNotes: Record<string, string> = {
  FOREIGN_LANGUAGE_1: "Ngoại ngữ 1 trong bản này là Tiếng Anh. Topic tóm tắt các chủ điểm và kĩ năng theo chương trình; nội dung cụ thể theo sách và kế hoạch của trường.",
  FOREIGN_LANGUAGE_2: "Ngoại ngữ 2 nằm ngoài phạm vi bản này; môn đã chọn trước đây chỉ được giữ để xem hoặc xóa.",
  ETHNIC_LANGUAGE: "Tiếng dân tộc thiểu số nằm ngoài phạm vi bản này; môn đã chọn trước đây chỉ được giữ để xem hoặc xóa.",
  LOCAL_EDUCATION: "Cần tỉnh/thành và tài liệu giáo dục địa phương của lớp học trước khi có Topic cho hoạt động này.",
  TECHNOLOGY: "Chọn mô đun Công nghệ lớp 9 theo kế hoạch của trường. Nếu chưa chọn, planner chỉ dùng phần hướng nghiệp chung; thực hành cần theo hướng dẫn của giáo viên.",
  PHYSICAL_EDUCATION: "Chọn môn thể thao mà trường đang dạy. Các Topic hỗ trợ ôn kiến thức và tự đánh giá; phần tập luyện cần theo hướng dẫn giáo viên và điều kiện thể lực.",
  ARTS: "Âm nhạc và Mĩ thuật dùng chủ đề mở; bài hát, chất liệu và đề tài cụ thể phụ thuộc trường.",
  INFORMATICS: "Chọn một nhánh Tin học lớp 8–9 mà trường đang dạy. Nếu chưa chọn, planner chỉ dùng nội dung chung.",
};

function SubjectsPanel({ studentId, grade }: { studentId: string; grade: number }) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<SelectionInput>();
  const [editing, setEditing] = useState<Selection | null>(null);
  const [open, setOpen] = useState(false);
  const [subjectDialogReady, setSubjectDialogReady] = useState(false);
  const [topicFor, setTopicFor] = useState<Selection | null>(null);
  const [topicsDialogReady, setTopicsDialogReady] = useState(false);
  const subjectId = Form.useWatch("subject_id", form);
  const variants = useQuery({ queryKey: ["curriculum-variants", grade, subjectId],
    queryFn: () => plannerInputsApi.curriculumVariants(grade, subjectId!), enabled: open && !!subjectId });
  const catalog = useQuery({ queryKey: ["subjects", grade], queryFn: () => plannerInputsApi.subjects(grade) });
  const selected = useQuery({ queryKey: ["student-subjects", studentId], queryFn: () => plannerInputsApi.selections(studentId) });
  const topics = useQuery({ queryKey: ["curriculum-topics", grade, topicFor?.subject_id, topicFor?.curriculum_variant_id],
    queryFn: () => plannerInputsApi.curriculumTopics(grade, topicFor!.subject_id, topicFor!.curriculum_variant_id), enabled: !!topicFor });
  const save = useMutation({
    mutationFn: (value: SelectionInput) => editing
      ? plannerInputsApi.updateSelection(studentId, editing.id, value)
      : plannerInputsApi.addSelection(studentId, value),
    onSuccess: async () => { await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["student-subjects", studentId] }),
      queryClient.invalidateQueries({ queryKey: ["slot-preview", studentId] }),
      queryClient.invalidateQueries({ queryKey: ["progress", studentId] }),
      queryClient.invalidateQueries({ queryKey: ["parent-dashboard"] }),
    ]); setOpen(false); message.success("Đã lưu môn học"); },
    onError: (error) => {
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      message.error(detail === "subject_has_no_topics" ? "Môn này chưa có Topic để lập kế hoạch." :
        detail === "subject_out_of_scope" ? "Môn này chưa được hỗ trợ trong bản hiện tại." :
        detail === "variant_has_active_tasks" ? "Nhánh cũ còn phiên chưa xong. Hãy lưu trữ kế hoạch cũ trước khi đổi nhánh." :
        detail === "curriculum_variant_mismatch" ? "Nhánh không phù hợp môn/lớp đang chọn." : "Không lưu được môn học");
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => plannerInputsApi.deleteSelection(studentId, id),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["student-subjects", studentId] }); message.success("Đã xóa môn học"); },
    onError: (error) => {
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      message.error(detail === "subject_has_active_tasks" ? "Môn còn phiên chưa xong. Lưu trữ kế hoạch cũ trước khi xóa môn." :
        detail === "subject_has_goals" ? "Hãy xóa mục tiêu liên quan trước khi xóa môn." : "Không xóa được môn học");
    },
  });
  const start = (item?: Selection) => {
    setSubjectDialogReady(false);
    setEditing(item ?? null);
    form.resetFields();
    form.setFieldsValue(item ? {
      subject_id: item.subject_id, strength_level: item.strength_level, target_level: item.target_level,
      is_weak_subject: !!item.is_weak_subject, is_goal_subject: !!item.is_goal_subject,
      priority_override: item.priority_override,
      curriculum_variant_id: item.curriculum_variant_id,
    } : { subject_id: undefined, strength_level: undefined, target_level: undefined,
      is_weak_subject: false, is_goal_subject: false, priority_override: undefined, curriculum_variant_id: null });
    setOpen(true);
  };
  return <Card title="Môn học" extra={<Button type="primary" onClick={() => start()}>Chọn môn</Button>}>
    <p className="panel-intro">Chọn môn con cần tự học và mức độ ưu tiên. Với môn có nhánh, chọn nội dung trường đang dạy.</p>
    {catalog.isError || selected.isError ? <Alert type="error" title="Không tải được môn học" /> : null}
    {catalog.isLoading || selected.isLoading ? <Spin /> : null}
    {selected.data?.length === 0 ? <EmptyState icon={<ReadOutlined />} title="Chọn những môn con đang học" description="Thêm môn, đặt mức hiện tại và mục tiêu. Các chủ đề được lấy từ chương trình đúng lớp của con." /> : null}
    {selected.data?.some((item) => catalog.data?.find((subject) => subject.id === item.subject_id)?.verified_topic_count === 0) ?
      <Alert type="warning" showIcon title="Một số môn đã chọn chưa có nội dung" description="Planner chưa thể lập kế hoạch cho các môn này. Hãy bỏ môn chưa có Topic hoặc chờ bổ sung chương trình phù hợp." /> : null}
    <div className="subject-selection-grid">{selected.data?.map(item => {
      const count = catalog.data?.find(subject => subject.id === item.subject_id)?.verified_topic_count;
      return <article className="goal-card" key={item.id} style={{padding:20}}><div className="subject-progress-heading"><div className="subject-progress-name"><SubjectMark name={item.name} /><strong>{item.name}</strong></div><Tag color={count ? "cyan" : "gold"}>{count === undefined ? "Đang tải" : count ? `${count} chủ đề chung` : "Chưa hỗ trợ"}</Tag></div>
        <div className="inline-meta" style={{margin:"12px 0"}}><span>Hiện tại {item.strength_level ?? "—"}/5</span><span>Mục tiêu {item.target_level ?? "—"}/5</span></div>{item.curriculum_variant_name && <p className="muted" style={{fontSize:12,marginBottom:12}}>{item.curriculum_variant_name}</p>}<div className="inline-meta">{!!item.is_weak_subject && <Tag color="gold">Cần củng cố</Tag>}{!!item.is_goal_subject && <Tag color="cyan">Môn mục tiêu</Tag>}</div>
        <div className="goal-card-controls"><Button size="small" onClick={() => { setTopicsDialogReady(false); setTopicFor(item); }}>Chủ đề</Button><Button size="small" onClick={() => start(item)}>Sửa</Button><Popconfirm title="Xóa môn này?" okText="Xóa" cancelText="Giữ lại" onConfirm={() => remove.mutate(item.id)}><Button size="small" type="text" danger disabled={remove.isPending}>Xóa</Button></Popconfirm></div>
      </article>;
    })}</div>
    <Modal title={editing ? "Sửa môn học" : "Chọn môn học"} open={open} onCancel={() => setOpen(false)} onOk={() => form.submit()} confirmLoading={save.isPending}
      afterOpenChange={setSubjectDialogReady} wrapProps={{ "aria-busy": !subjectDialogReady || variants.isFetching }} closable={{ disabled: !subjectDialogReady }}
      okButtonProps={{ disabled: !subjectDialogReady || variants.isFetching || variants.isError || catalog.isLoading || catalog.isError }} forceRender>
      {!editing ? <Alert style={{ marginBottom: 16 }} type="info" showIcon title="Ngoại ngữ 1 là Tiếng Anh" description="Giáo dục địa phương cần tài liệu theo tỉnh/thành nên hiện chưa thể chọn. Ngoại ngữ 2 và Tiếng dân tộc không thuộc phạm vi bản này." /> : null}
      <Form name={`subject-selection-${studentId}`} form={form} layout="vertical" disabled={!subjectDialogReady || save.isPending}
        onFinish={(value) => { if (subjectDialogReady && !variants.isFetching && !variants.isError && !save.isPending) save.mutate(value); }}>
        <Form.Item name="subject_id" label="Môn" rules={[{ required: true, message: "Chọn môn" }]}>
          <Select virtual={false} disabled={!!editing || !subjectDialogReady || save.isPending} onChange={() => form.setFieldValue("curriculum_variant_id", null)} options={(catalog.data ?? []).filter((s: Subject) =>
            !!editing || (s.code !== "FOREIGN_LANGUAGE_2" && s.code !== "ETHNIC_LANGUAGE" && !selected.data?.some((x) => x.subject_id === s.id))).map((s: Subject) => ({
            value: s.id,
            disabled: !editing && !s.verified_topic_count,
            label: `${s.name} · ${s.verified_topic_count ? `${s.verified_topic_count} Topic chung` : "chưa hỗ trợ lập kế hoạch"}`,
          }))} />
        </Form.Item>
        {variants.isError ? <Alert type="error" title="Không tải được nhánh chương trình" action={<Button onClick={() => void variants.refetch()}>Thử lại</Button>} /> : null}
        {subjectId && (variants.isFetching || variants.isError || !!variants.data?.length) ? <Form.Item name="curriculum_variant_id" label="Nhánh/mô đun trường đang dạy" extra="Chọn theo chương trình của trường. Để trống thì chỉ xếp các Topic chung.">
          <Select virtual={false} allowClear placeholder={variants.isFetching ? "Đang tải nhánh chương trình…" : "Chỉ nội dung chung"}
            disabled={!subjectDialogReady || variants.isFetching || variants.isError || save.isPending} loading={variants.isFetching} options={(variants.data ?? []).map((variant) => ({
            value: variant.id, label: variant.name, disabled: !variant.topic_count,
          }))} />
        </Form.Item> : null}
        <Space wrap>
          <Form.Item name="strength_level" label="Mức hiện tại (1–5)"><InputNumber min={1} max={5} /></Form.Item>
          <Form.Item name="target_level" label="Mục tiêu (1–5)" extra="Mỗi mức tương ứng 20 điểm nắm vững ước lượng. Để trống dùng mức 4."><InputNumber min={1} max={5} /></Form.Item>
          <Form.Item name="priority_override" label="Ưu tiên (0–100)"><InputNumber min={0} max={100} /></Form.Item>
        </Space>
        <Form.Item name="is_weak_subject" valuePropName="checked"><Checkbox>Cần củng cố</Checkbox></Form.Item>
        <Form.Item name="is_goal_subject" valuePropName="checked"><Checkbox>Môn mục tiêu</Checkbox></Form.Item>
      </Form>
    </Modal>
    <Modal title={`Chương trình ${topicFor?.name ?? "môn học"} · Lớp ${grade}`} open={!!topicFor} onCancel={() => setTopicFor(null)} footer={null} width={680}
      afterOpenChange={setTopicsDialogReady} wrapProps={{ "aria-busy": !topicsDialogReady || topics.isFetching }} closable={{ disabled: !topicsDialogReady }} destroyOnHidden>
      {(() => {
        const code = catalog.data?.find((subject) => subject.id === topicFor?.subject_id)?.code;
        const note = code && (code !== "TECHNOLOGY" || grade === 9) && (code !== "INFORMATICS" || grade >= 8) ? curriculumNotes[code] : undefined;
        return note ? <Alert type="info" showIcon style={{ marginBottom: 12 }} title="Phạm vi Topic hiện có" description={note} /> : null;
      })()}
      {topics.isLoading ? <Spin /> : null}
      {topics.isError ? <Alert type="error" title="Không tải được chủ đề chương trình" /> : null}
      {topics.data?.length === 0 ? <Empty description="Chưa có Topic cho môn và lớp này" /> : null}
      {topics.data?.length ? <>
        <Typography.Paragraph type="secondary">Các Topic tóm tắt nội dung chương trình theo từng lớp, có tham chiếu trang/mục của văn bản nguồn. Thời lượng là ước tính của planner, không phải số tiết bắt buộc; hãy đối chiếu bài học và hoạt động thực hành với kế hoạch của trường.</Typography.Paragraph>
        <List dataSource={topics.data} renderItem={(topic) => <List.Item>
          <Space orientation="vertical" style={{ width: "100%" }}>
            <Space wrap><Typography.Text strong>{topic.order_index}. {topic.title}</Typography.Text><Typography.Text type="secondary">~{topic.estimated_minutes} phút</Typography.Text></Space>
            <Typography.Text>{topic.learning_objective}</Typography.Text>
            {topic.curriculum_variant_id ? <Tag>Nhánh đã chọn</Tag> : null}
            {topic.source_reference ? <Typography.Text type="secondary">Đối chiếu: {topic.source_reference}</Typography.Text> : null}
          </Space>
        </List.Item>} />
        <Typography.Paragraph type="secondary">Nguồn chương trình: {topics.data[0].curriculum_version}</Typography.Paragraph>
        <Space wrap>{[...new Set(topics.data.map((topic) => topic.source_url))].map((source, index) =>
          <Typography.Link key={source} href={source} target="_blank" rel="noreferrer">Văn bản nguồn {index + 1}</Typography.Link>)}</Space>
      </> : null}
    </Modal>
  </Card>;
}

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
  const tabs = ["subjects","goals","schedule","settings","preview"];
  const activeTab = tabs.includes(params.get("tab") ?? "") ? params.get("tab")! : "subjects";
  const setActiveTab = (value:string) => { const next = new URLSearchParams(params); next.set("tab",value); setParams(next,{replace:true}); };
  const [activeSchedule,setActiveSchedule] = useState<string>("overview");
  const students = useQuery({queryKey:["students"],queryFn:studentsApi.list});
  const student = students.data?.find(item => item.id === studentId);
  const selected = useQuery({queryKey:["student-subjects",studentId],queryFn:() => plannerInputsApi.selections(studentId!),enabled:!!studentId && !!student});
  if(!studentId) return <Alert type="error" showIcon title="Thiếu mã học sinh" />;
  if(students.isLoading) return <LoadingState />;
  if(students.isError) return <Alert type="error" showIcon title="Không tải được học sinh" action={<Button onClick={() => void students.refetch()}>Thử lại</Button>} />;
  if(!student || !student.grade) return <Alert type="error" showIcon title="Không tìm thấy hồ sơ học sinh" action={<Button onClick={() => navigate("/parent/dashboard")}>Về hồ sơ học sinh</Button>} />;
  return <div className="page-stack">
    <div><Button type="text" onClick={() => navigate("/parent/dashboard")} style={{paddingInline:0}}>← Hồ sơ học sinh</Button></div>
    <PageHeader eyebrow={`THIẾT LẬP CÁ NHÂN · LỚP ${student.grade}`} title={`Thiết lập kế hoạch cho ${student.full_name}`} description="Chọn môn, sắp xếp nhịp sinh hoạt và kiểm tra lịch trước khi tạo kế hoạch."
      action={<Button type="primary" icon={<CalendarOutlined />} onClick={() => setActiveTab("preview")}>Xem trước kế hoạch</Button>} />
    <div className="setup-steps"><button className="setup-step" onClick={() => setActiveTab("subjects")}><span>01</span><div><strong>Môn & mục tiêu</strong><p>{selected.data?.length ? `${selected.data.length} môn đã chọn` : "Con muốn tập trung vào điều gì?"}</p></div></button><button className="setup-step" onClick={() => setActiveTab("schedule")}><span>02</span><div><strong>Lịch & nhịp học</strong><p>Giờ ở trường, giờ rảnh và khoảng nghỉ</p></div></button><button className="setup-step" onClick={() => setActiveTab("preview")}><span>03</span><div><strong>Kiểm tra & tạo lịch</strong><p>Xem sức chứa tuần và phiên dự kiến</p></div></button></div>
    <div className="setup-shell">
      <MobileTabSelect label="Phần thiết lập" value={activeTab} onChange={setActiveTab} options={[{value:"subjects",label:"Môn học"},{value:"goals",label:"Mục tiêu"},{value:"schedule",label:"Lịch và thời gian"},{value:"settings",label:"Giới hạn học"},{value:"preview",label:"Xem trước giờ học"}]} />
      <Tabs className="setup-tabs" activeKey={activeTab} onChange={setActiveTab} items={[
        {key:"subjects",label:"Môn học",children:<SubjectsPanel studentId={studentId} grade={student.grade} />},
        {key:"goals",label:"Mục tiêu",children:<GoalsPanel studentId={studentId} />},
        {key:"schedule",label:"Lịch và thời gian",children:<><MobileTabSelect label="Loại lịch" value={activeSchedule} onChange={setActiveSchedule} options={[{value:"overview",label:"Toàn bộ lịch (Tổng quan)"}, ...(Object.keys(scheduleLabels) as ScheduleKind[]).map(kind => ({value:kind,label:scheduleLabels[kind]}))]} /><Tabs className="setup-schedule-tabs" activeKey={activeSchedule} onChange={key => setActiveSchedule(key)} items={[{key:"overview",label:"Toàn bộ lịch (Tổng quan)",children:<MasterScheduleView studentId={studentId} onNavigateTab={k => setActiveSchedule(k)} />}, ...(Object.keys(scheduleLabels) as ScheduleKind[]).map(kind => ({key:kind,label:scheduleLabels[kind],children:<SchedulePanel studentId={studentId} kind={kind} />}))]} /></>},
        {key:"settings",label:"Giới hạn học",children:<SettingsPanel studentId={studentId} />},
        {key:"preview",label:"Xem trước giờ học",children:<PreviewPanel studentId={studentId} timezone={student.timezone} />},
      ]} />
    </div>
  </div>;
}
