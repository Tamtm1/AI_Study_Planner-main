import { AppButton } from "@/components/common/AppButton";
import { useMockStore } from "@/mock/store/mockStore";
import type { DayOfWeek } from "@/types";
import { PlusCircleOutlined } from "@ant-design/icons";
import { Form, Input, InputNumber, Modal, Select, message } from "antd";

interface AddCustomTaskModalProps {
  open: boolean;
  onClose: () => void;
  defaultDay?: DayOfWeek;
}

const DAYS_OPTIONS: { label: string; value: DayOfWeek }[] = [
  { label: "Thứ Hai", value: "monday" },
  { label: "Thứ Ba", value: "tuesday" },
  { label: "Thứ Tư", value: "wednesday" },
  { label: "Thứ Năm", value: "thursday" },
  { label: "Thứ Sáu", value: "friday" },
  { label: "Thứ Bảy", value: "saturday" },
  { label: "Chủ Nhật", value: "sunday" },
];

const SUBJECT_OPTIONS = [
  { label: "Toán học", value: "Toán học" },
  { label: "Tiếng Anh", value: "Tiếng Anh" },
  { label: "Ngữ văn", value: "Ngữ văn" },
  { label: "Khoa học tự nhiên", value: "Khoa học tự nhiên" },
  { label: "Lịch sử & Địa lý", value: "Lịch sử & Địa lý" },
  { label: "Tin học", value: "Tin học" },
];

export const AddCustomTaskModal = ({ open, onClose, defaultDay = "monday" }: AddCustomTaskModalProps) => {
  const [form] = Form.useForm();
  const { addCustomTask } = useMockStore();

  const handleFinish = (values: {
    title: string;
    subject: string;
    dayKey: DayOfWeek;
    startTime: string;
    endTime: string;
    estimatedMinutes: number;
    priority: 1 | 2 | 3 | 4 | 5;
  }) => {
    addCustomTask({
      title: values.title,
      subject: values.subject,
      dayKey: values.dayKey,
      taskType: "study",
      scheduledStart: `2026-09-21T${values.startTime}:00`,
      scheduledEnd: `2026-09-21T${values.endTime}:00`,
      estimatedMinutes: values.estimatedMinutes,
      status: "pending",
      priority: values.priority,
      planId: "plan-2026-w38",
      difficultyRating: undefined,
    });
    message.success("Đã thêm buổi tự học vào thời khóa biểu!");
    form.resetFields();
    onClose();
  };

  return (
    <Modal
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <PlusCircleOutlined style={{ color: "var(--color-primary)" }} />
          <span>Thêm Buổi Tự Học / Bài Tập Mới</span>
        </div>
      }
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnClose
      width={520}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        initialValues={{
          dayKey: defaultDay,
          subject: "Toán học",
          startTime: "19:30",
          endTime: "20:30",
          estimatedMinutes: 60,
          priority: 3,
        }}
        style={{ marginTop: 16 }}
      >
        <Form.Item name="title" label="Tiêu đề buổi tự học / Bài tập" rules={[{ required: true, message: "Vui lòng nhập tên bài tập" }]}>
          <Input placeholder="VD: Giải 10 câu hình học ôn thi giữa kỳ..." />
        </Form.Item>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Form.Item name="subject" label="Môn học" rules={[{ required: true }]}>
            <Select options={SUBJECT_OPTIONS} />
          </Form.Item>
          <Form.Item name="dayKey" label="Ngày học trong tuần" rules={[{ required: true }]}>
            <Select options={DAYS_OPTIONS} />
          </Form.Item>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
          <Form.Item name="startTime" label="Bắt đầu" rules={[{ required: true }]}>
            <Input placeholder="19:30" />
          </Form.Item>
          <Form.Item name="endTime" label="Kết thúc" rules={[{ required: true }]}>
            <Input placeholder="20:30" />
          </Form.Item>
          <Form.Item name="estimatedMinutes" label="Số phút">
            <InputNumber min={15} max={180} style={{ width: "100%" }} />
          </Form.Item>
        </div>

        <Form.Item name="priority" label="Độ ưu tiên">
          <Select
            options={[
              { label: "Mức 5 - Rất cao (Gấp)", value: 5 },
              { label: "Mức 4 - Cao", value: 4 },
              { label: "Mức 3 - Tiêu chuẩn", value: 3 },
              { label: "Mức 2 - Thấp", value: 2 },
              { label: "Mức 1 - Rất thấp", value: 1 },
            ]}
          />
        </Form.Item>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
          <AppButton onClick={onClose}>Hủy</AppButton>
          <AppButton variant="primary" htmlType="submit">
            Lưu vào lịch
          </AppButton>
        </div>
      </Form>
    </Modal>
  );
};
