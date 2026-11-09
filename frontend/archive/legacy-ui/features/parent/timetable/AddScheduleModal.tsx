import React from "react";
import { Form, Input, Modal, Select, message } from "antd";
import { useMockStore } from "@/mock/store/mockStore";
import type { DayOfWeek } from "@/types";
import { AppButton } from "@/components/common/AppButton";

interface AddScheduleModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Modal to Add New Extra Class or Schedule Slot
 * Strictly < 200 lines.
 */
export const AddScheduleModal: React.FC<AddScheduleModalProps> = ({ open, onClose }) => {
  const [form] = Form.useForm();
  const { addExtraClass } = useMockStore();

  const handleFinish = (values: {
    title: string;
    subject: string;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
    location: string;
    teacherName: string;
  }) => {
    addExtraClass({
      ...values,
      color: "#4361ee",
    });
    message.success("Đã thêm lớp học thêm thành công! Lịch AI sẽ tự động tránh khung giờ này.");
    form.resetFields();
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title="➕ Thêm Lớp Học Thêm / Bồi Dưỡng"
      footer={null}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={handleFinish} initialValues={{ dayOfWeek: "wednesday", startTime: "18:00", endTime: "19:30" }}>
        <Form.Item name="title" label="Tên khóa học / Lớp" rules={[{ required: true, message: "Nhập tên khóa học" }]}>
          <Input placeholder="Ví dụ: Bồi dưỡng Toán nâng cao 8" />
        </Form.Item>

        <Form.Item name="subject" label="Môn học" rules={[{ required: true, message: "Chọn môn học" }]}>
          <Select
            placeholder="Chọn môn"
            options={[
              { label: "Toán học", value: "Toán học" },
              { label: "Tiếng Anh", value: "Tiếng Anh" },
              { label: "Khoa học Tự nhiên", value: "Khoa học Tự nhiên" },
              { label: "Ngữ văn", value: "Ngữ văn" },
              { label: "Kỹ năng / Thể chất", value: "Thể chất" },
            ]}
          />
        </Form.Item>

        <div style={{ display: "flex", gap: 12 }}>
          <Form.Item name="dayOfWeek" label="Thứ trong tuần" rules={[{ required: true }]} style={{ flex: 1 }}>
            <Select
              options={[
                { label: "Thứ Hai", value: "monday" },
                { label: "Thứ Ba", value: "tuesday" },
                { label: "Thứ Tư", value: "wednesday" },
                { label: "Thứ Năm", value: "thursday" },
                { label: "Thứ Sáu", value: "friday" },
                { label: "Thứ Bảy", value: "saturday" },
                { label: "Chủ Nhật", value: "sunday" },
              ]}
            />
          </Form.Item>
          <Form.Item name="startTime" label="Bắt đầu (HH:mm)" rules={[{ required: true }]} style={{ flex: 1 }}>
            <Input placeholder="17:30" />
          </Form.Item>
          <Form.Item name="endTime" label="Kết thúc (HH:mm)" rules={[{ required: true }]} style={{ flex: 1 }}>
            <Input placeholder="19:00" />
          </Form.Item>
        </div>

        <Form.Item name="teacherName" label="Giáo viên / Trung tâm" rules={[{ required: true, message: "Nhập tên giáo viên" }]}>
          <Input placeholder="Ví dụ: Cô Lan Hương - THCS Trưng Vương" />
        </Form.Item>

        <Form.Item name="location" label="Địa điểm học" rules={[{ required: true, message: "Nhập địa chỉ" }]}>
          <Input placeholder="Ví dụ: 45 Nguyễn Huệ hoặc Học Online Zoom" />
        </Form.Item>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
          <AppButton onClick={onClose}>Hủy</AppButton>
          <AppButton variant="primary" htmlType="submit">
            Lưu lịch học
          </AppButton>
        </div>
      </Form>
    </Modal>
  );
};
