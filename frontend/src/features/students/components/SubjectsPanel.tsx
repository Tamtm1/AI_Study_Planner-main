import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Checkbox, Empty, Form, InputNumber, Popconfirm, Select, Space, Spin, Tag, Typography } from "antd";
import { ReadOutlined } from "@ant-design/icons";
import { isAxiosError } from "axios";
import { Modal } from "@/components/ui/Modal";
import { DataList as List } from "@/components/ui/DataList";
import { EmptyState } from "@/components/common/EmptyState";
import { SubjectMark } from "@/components/ui/SubjectBadge";
import { plannerInputsApi, type Selection, type SelectionInput, type Subject } from "@/features/students/api/plannerInputsApi";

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

export function SubjectsPanel({ studentId, grade }: { studentId: string; grade: number }) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<SelectionInput>();
  const [editing, setEditing] = useState<Selection | null>(null);
  const [open, setOpen] = useState(false);
  const [subjectDialogReady, setSubjectDialogReady] = useState(false);
  const [topicFor, setTopicFor] = useState<Selection | null>(null);
  const [topicsDialogReady, setTopicsDialogReady] = useState(false);
  const subjectId = Form.useWatch("subject_id", form);
  const variants = useQuery({
    queryKey: ["curriculum-variants", grade, subjectId],
    queryFn: () => plannerInputsApi.curriculumVariants(grade, subjectId!),
    enabled: open && !!subjectId,
  });
  const catalog = useQuery({
    queryKey: ["subjects", grade],
    queryFn: () => plannerInputsApi.subjects(grade),
  });
  const selected = useQuery({
    queryKey: ["student-subjects", studentId],
    queryFn: () => plannerInputsApi.selections(studentId),
  });
  const topics = useQuery({
    queryKey: ["curriculum-topics", grade, topicFor?.subject_id, topicFor?.curriculum_variant_id],
    queryFn: () => plannerInputsApi.curriculumTopics(grade, topicFor!.subject_id, topicFor!.curriculum_variant_id),
    enabled: !!topicFor,
  });
  const save = useMutation({
    mutationFn: (value: SelectionInput) => editing
      ? plannerInputsApi.updateSelection(studentId, editing.id, value)
      : plannerInputsApi.addSelection(studentId, value),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["student-subjects", studentId] }),
        queryClient.invalidateQueries({ queryKey: ["slot-preview", studentId] }),
        queryClient.invalidateQueries({ queryKey: ["progress", studentId] }),
        queryClient.invalidateQueries({ queryKey: ["parent-dashboard"] }),
      ]);
      setOpen(false);
      message.success("Đã lưu môn học");
    },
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
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["student-subjects", studentId] });
      message.success("Đã xóa môn học");
    },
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
      subject_id: item.subject_id,
      strength_level: item.strength_level,
      target_level: item.target_level,
      is_weak_subject: !!item.is_weak_subject,
      is_goal_subject: !!item.is_goal_subject,
      priority_override: item.priority_override,
      curriculum_variant_id: item.curriculum_variant_id,
    } : {
      subject_id: undefined,
      strength_level: undefined,
      target_level: undefined,
      is_weak_subject: false,
      is_goal_subject: false,
      priority_override: undefined,
      curriculum_variant_id: null,
    });
    setOpen(true);
  };

  return <Card title="Môn học cần tập trung" extra={<Button type="primary" onClick={() => start()}>Chọn môn</Button>}>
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
