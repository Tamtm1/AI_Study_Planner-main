import React from "react";
import { Form, Input, InputNumber, Modal, Select, message } from "antd";
import { useMockStore } from "@/mock/store/mockStore";
import type { GoalPriority } from "@/types";
import { AppButton } from "@/components/common/AppButton";

interface CreateGoalModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Modal to Create New Goal Aligned with National Curriculum
 * Strictly < 200 lines.
 */
export const CreateGoalModal: React.FC<CreateGoalModalProps> = ({ open, onClose }) => {
  const [form] = Form.useForm();
  const { addGoal } = useMockStore();

  const handleFinish = (values: {
    title: string;
    description?: string;
    subject: string;
    priority: GoalPriority;
    targetDate: string;
    weeklyHoursTarget: number;
  }) => {
    addGoal(values);
    message.success("Đã tạo mục tiêu mới thành công! AI sẽ cập nhật kế hoạch tuần.");
    form.resetFields();
    onClose();
  };

  return (
    <Modal open={open} onCancel={onClose} title="🎯 Thiết Lập Mục Tiêu Học Tập Mới" footer={null} destroyOnClose>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        initialValues={{ priority: "high", weeklyHoursTarget: 5, targetDate: "2026-11-15" }}
      >
        <Form.Item name="title" label="Tiêu đề mục tiêu" rules={[{ required: true, message: "Nhập tiêu đề mục tiêu" }]}>
          <Input placeholder="Ví dụ: Đạt 8.5+ điểm Tiếng Anh Giữa kỳ I" />
        </Form.Item>

        <div style={{ display: "flex", gap: 12 }}>
          <Form.Item name="subject" label="Môn học" rules={[{ required: true }]} style={{ flex: 1 }}>
            <Select
              options={[
                { label: "Toán học", value: "Toán học" },
                { label: "Tiếng Anh", value: "Tiếng Anh" },
                { label: "Khoa học Tự nhiên", value: "Khoa học Tự nhiên" },
                { label: "Ngữ văn", value: "Ngữ văn" },
              ]}
            />
          </Form.Item>
          <Form.Item name="priority" label="Độ ưu tiên" rules={[{ required: true }]} style={{ flex: 1 }}>
            <Select
              options={[
                { label: "Bình thường", value: "medium" },
                { label: "Ưu tiên cao", value: "high" },
                { label: "Cực kỳ cấp thiết", value: "critical" },
              ]}
            />
          </Form.Item>
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <Form.Item name="targetDate" label="Ngày hạn chót (YYYY-MM-DD)" rules={[{ required: true }]} style={{ flex: 1 }}>
            <Input placeholder="2026-11-15" />
          </Form.Item>
          <Form.Item name="weeklyHoursTarget" label="Số giờ học/tuần" rules={[{ required: true }]} style={{ flex: 1 }}>
            <InputNumber min={1} max={20} style={{ width: "100%" }} />
          </Form.Item>
        </div>

        <Form.Item name="description" label="Chi tiết nội dung cần đạt">
          <Input.TextArea rows={3} placeholder="Ví dụ: Nắm chắc từ vựng 4 bài đầu, làm 5 đề thi mẫu..." />
        </Form.Item>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
          <AppButton onClick={onClose}>Hủy</AppButton>
          <AppButton variant="primary" htmlType="submit">
            Tạo mục tiêu
          </AppButton>
        </div>
      </Form>
    </Modal>
  );
};
