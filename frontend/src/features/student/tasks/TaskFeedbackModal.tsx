import { useState } from "react";
import { Input, InputNumber, Rate, Space, Typography } from "antd";
import { Modal } from "@/components/ui/Modal";
import type { StudyTask } from "@/types";

const difficultyLabels = ["Rất dễ", "Dễ", "Vừa", "Khó", "Rất khó"];
const confidenceLabels = ["Chưa nhớ", "Nhớ ít", "Nhớ một phần", "Nhớ tốt", "Đã nắm vững"];

interface TaskFeedbackModalProps {
  task: StudyTask | null;
  open: boolean;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (feedback: { actual_minutes: number; difficulty_rating: number; confidence_rating: number; feedback_note?: string }) => Promise<void>;
}

export function TaskFeedbackModal({ task, open, loading = false, onClose, onSubmit }: TaskFeedbackModalProps) {
  if (!task || !open) return null;
  return <TaskFeedbackForm key={task.id} task={task} loading={loading} onClose={onClose} onSubmit={onSubmit} />;
}

function TaskFeedbackForm({ task, loading, onClose, onSubmit }: Omit<TaskFeedbackModalProps, "open" | "task"> & { task: StudyTask }) {
  const [actualMinutes, setActualMinutes] = useState(task.estimatedMinutes);
  const [difficulty, setDifficulty] = useState(3);
  const [confidence, setConfidence] = useState(3);
  const [note, setNote] = useState("");
  const submit = async () => {
    try {
      await onSubmit({ actual_minutes: actualMinutes, difficulty_rating: difficulty,
        confidence_rating: confidence, feedback_note: note.trim() || undefined });
    } catch {
      // Keep the dialog open so the student can retry after the API reports the failure.
    }
  };

  return <Modal open onCancel={onClose} title="Hoàn thành phiên học" okText="Lưu kết quả"
    cancelText="Để sau" confirmLoading={loading} onOk={() => void submit()}>
    <Typography.Paragraph strong>{task.title}</Typography.Paragraph>
    <Typography.Paragraph type="secondary">Đánh giá đúng cảm nhận của em. Kết quả dùng để ước lượng tiến độ và chọn ngày ôn tiếp theo.</Typography.Paragraph>
    <Space orientation="vertical" style={{ width: "100%" }} size="middle">
      <label>Thời gian đã học (phút)<br />
        <InputNumber min={0} max={600} precision={0} value={actualMinutes} onChange={(value) => setActualMinutes(value ?? 0)} style={{ width: "100%" }} />
      </label>
      <div>
        <Typography.Text strong>Mức độ khó</Typography.Text><br />
        <Rate allowClear={false} tooltips={difficultyLabels} value={difficulty} onChange={setDifficulty} />
        <Typography.Text type="secondary"> {difficultyLabels[difficulty - 1]}</Typography.Text>
      </div>
      <div>
        <Typography.Text strong>Mức độ ghi nhớ</Typography.Text><br />
        <Rate allowClear={false} tooltips={confidenceLabels} value={confidence} onChange={setConfidence} />
        <Typography.Text type="secondary"> {confidenceLabels[confidence - 1]}</Typography.Text>
      </div>
      <Input.TextArea rows={3} maxLength={1000} showCount placeholder="Ghi chú (không bắt buộc)"
        value={note} onChange={(event) => setNote(event.target.value)} />
    </Space>
  </Modal>;
}
