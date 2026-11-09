import { useState } from "react";
import { Alert, App, Form, Input, Typography } from "antd";
import { Modal } from "@/components/ui/Modal";
import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezonePlugin from "dayjs/plugin/timezone";
import { tasksApi } from "@/features/student/api/tasksApi";
import type { GeneratedTask } from "@/features/students/api/plannerInputsApi";

dayjs.extend(utc);
dayjs.extend(timezonePlugin);

export function RescheduleTaskModal({ task, timezone, weekStart, weekEnd, onClose, onSaved }: {
  task: GeneratedTask; timezone: string; weekStart: string; weekEnd: string; onClose: () => void; onSaved: () => Promise<unknown>;
}) {
  const { message } = App.useApp();
  const [form] = Form.useForm<{ date: string; time: string }>();
  const [eventId] = useState(() => crypto.randomUUID());
  const original = dayjs(task.start).tz(timezone);
  const today = dayjs().tz(timezone).format("YYYY-MM-DD");
  const move = useMutation({ mutationFn: ({ date, time }: { date: string; time: string }) => {
    const value = dayjs.tz(`${date} ${time}`, "YYYY-MM-DD HH:mm", timezone);
    if (!value.isValid() || value.format("YYYY-MM-DD HH:mm") !== `${date} ${time}`) throw new Error("invalid-local-time");
    return tasksApi.reschedule(task.id, eventId, value.format("YYYY-MM-DDTHH:mm:ssZ"));
  }, onSuccess: async () => { await onSaved(); message.success("Đã dời phiên học"); onClose(); } });
  const code = isAxiosError(move.error) ? move.error.response?.data?.detail : null;
  return <Modal open title="Dời phiên học" okText="Lưu giờ mới" cancelText="Giữ lịch cũ" confirmLoading={move.isPending}
    onCancel={() => { if (!move.isPending) onClose(); }} onOk={() => form.submit()}>
    <Typography.Paragraph strong>{task.subject_name}: {task.learning_unit_title ?? task.topic_title}</Typography.Paragraph>
    <Typography.Paragraph type="secondary">Giữ thời lượng {task.planned_minutes} phút, chọn giờ rảnh trong tuần của kế hoạch. Giờ trường, nghỉ, ngủ và giới hạn học vẫn được kiểm tra.</Typography.Paragraph>
    <Form form={form} layout="vertical" requiredMark={false} initialValues={{ date: original.format("YYYY-MM-DD") < today ? today : original.format("YYYY-MM-DD"), time: original.format("HH:mm") }} onFinish={values => move.mutate(values)}>
      <Form.Item name="date" label="Ngày học mới" rules={[{ required: true, message: "Chọn ngày học" }]}><Input type="date" min={today > weekStart ? today : weekStart} max={weekEnd} /></Form.Item>
      <Form.Item name="time" label="Giờ bắt đầu mới" rules={[{ required: true, message: "Chọn giờ bắt đầu" }]}><Input type="time" step={60} /></Form.Item>
    </Form>
    {move.isError && <Alert type="error" showIcon title={code === "planner_inputs_changed" ? "Lịch đã thay đổi. Đóng hộp thoại, tải lại và chọn giờ mới." : "Giờ mới chưa phù hợp"} description="Chọn giờ trong tương lai, nằm trong giờ rảnh và đủ khoảng nghỉ với các phiên khác. Kiểm tra kết nối rồi thử lại nếu chưa lưu được." />}
  </Modal>;
}
