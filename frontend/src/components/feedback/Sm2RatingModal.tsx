import React, { useState } from "react";
import { Input, Rate, Typography, message } from "antd";
import { Modal } from "@/components/ui/Modal";
import type { StudyTask } from "@/types";
import { AppButton } from "../common/AppButton";

interface Sm2RatingModalProps {
  task: StudyTask | null;
  open: boolean;
  onClose: () => void;
  onSubmit: (taskId: string, rating: number, feedbackNote?: string) => void;
}

const desc = [
  "1★ Rất khó / Quên hoàn toàn",
  "2★ Khó / Nhớ mang máng",
  "3★ Vừa phải / Cần suy nghĩ",
  "4★ Dễ / Nhớ tốt",
  "5★ Rất dễ / Thuần thục",
];

/**
 * SM-2 Spaced Repetition Quality Rating Modal
 * Strictly < 200 lines.
 */
export const Sm2RatingModal: React.FC<Sm2RatingModalProps> = ({
  task,
  open,
  onClose,
  onSubmit,
}) => {
  const [rating, setRating] = useState<number>(4);
  const [note, setNote] = useState<string>("");

  if (!task) return null;

  const handleConfirm = () => {
    onSubmit(task.id, rating, note);
    message.success("Chúc mừng bạn đã hoàn thành buổi học! Phản hồi đã được ghi nhận.");
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title="🎉 Hoàn thành bài học & Tự đánh giá ghi nhớ"
      footer={[
        <AppButton key="cancel" onClick={onClose}>
          Hủy
        </AppButton>,
        <AppButton key="submit" variant="primary" onClick={handleConfirm}>
          Lưu đánh giá
        </AppButton>,
      ]}
    >
      <div style={{ padding: "8px 0" }}>
        <Typography.Paragraph strong style={{ fontSize: 15, marginBottom: 4 }}>
          {task.title}
        </Typography.Paragraph>
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          Môn: {task.subject} | Thời lượng: {task.estimatedMinutes} phút
        </Typography.Text>

        <div style={{ marginTop: 20, textAlign: "center" }}>
          <Typography.Text style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>
            Mức độ ghi nhớ và tiếp thu kiến thức hôm nay:
          </Typography.Text>
          <Rate tooltips={desc} onChange={setRating} value={rating} style={{ fontSize: 28 }} />
          <div style={{ marginTop: 8, color: "#4361ee", fontWeight: 600, fontSize: 13 }}>
            {desc[rating - 1]}
          </div>
        </div>

        <div style={{ marginTop: 20 }}>
          <Typography.Text style={{ display: "block", marginBottom: 6, fontSize: 13 }}>
            Ghi chú bài học (Tùy chọn):
          </Typography.Text>
          <Input.TextArea
            rows={3}
            placeholder="Ví dụ: Đã hiểu cách giải bài tập 4, cần ôn lại định nghĩa..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
};
