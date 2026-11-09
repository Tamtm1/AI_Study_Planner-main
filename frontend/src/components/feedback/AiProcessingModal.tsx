import { CheckCircleFilled, LoadingOutlined, RobotOutlined } from "@ant-design/icons";
import { Progress, Steps } from "antd";
import { Modal } from "@/components/ui/Modal";
import { useEffect, useState } from "react";

interface AiProcessingModalProps {
  open: boolean;
  onFinish?: () => void;
  title?: string;
}

const AI_STEPS = [
  { title: "Phân tích dữ liệu học sinh", desc: "Quét lịch học thêm, ma trận kỹ năng & mục tiêu điểm số" },
  { title: "Phân bổ lịch và lịch ôn", desc: "Tối ưu hóa khung giờ không bị trùng và tính chu kỳ lặp lại ngắt quãng" },
  { title: "Bổ sung hướng dẫn học", desc: "Soạn kế hoạch chi tiết từng buổi học & gợi ý bài tập trọng tâm" },
];

export const AiProcessingModal = ({ open, onFinish, title = "AI Đang Thiết Kế Lịch Học..." }: AiProcessingModalProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [percent, setPercent] = useState(15);

  useEffect(() => {
    if (!open) return;

    const t1 = setTimeout(() => {
      setCurrentStep(1);
      setPercent(55);
    }, 900);

    const t2 = setTimeout(() => {
      setCurrentStep(2);
      setPercent(90);
    }, 1800);

    const t3 = setTimeout(() => {
      setPercent(100);
      setTimeout(() => {
        if (onFinish) onFinish();
        setCurrentStep(0);
        setPercent(15);
      }, 400);
    }, 2500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [open, onFinish]);

  return (
    <Modal
      open={open}
      footer={null}
      closable={false}
      centered
      width={480}
      styles={{ body: { textAlign: "center", padding: "28px 24px" } }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 20,
          background: "linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)",
          color: "#FFFFFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 30,
          margin: "0 auto 16px auto",
          boxShadow: "0 8px 24px rgba(37, 99, 235, 0.3)",
          animation: "float 3s ease-in-out infinite",
        }}
      >
        <RobotOutlined />
      </div>

      <h3 style={{ margin: "0 0 8px 0", fontSize: 18, fontWeight: 700, color: "var(--text-primary)" }}>{title}</h3>
      <p style={{ margin: "0 0 20px 0", fontSize: 13, color: "var(--text-secondary)" }}>
        Hệ thống xếp phiên theo mục tiêu, giờ rảnh và kết quả học; hướng dẫn có nguồn hệ thống hoặc Gemini.
      </p>

      <Progress
        percent={percent}
        status="active"
        strokeColor={{ "0%": "#2563EB", "100%": "#10B981" }}
        style={{ marginBottom: 24 }}
      />

      <Steps
        direction="vertical"
        size="small"
        current={currentStep}
        items={AI_STEPS.map((s, idx) => ({
          title: <span style={{ fontWeight: 600, fontSize: 13 }}>{s.title}</span>,
          description: <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{s.desc}</span>,
          icon:
            idx < currentStep ? (
              <CheckCircleFilled style={{ color: "#10B981" }} />
            ) : idx === currentStep ? (
              <LoadingOutlined style={{ color: "#2563EB" }} />
            ) : undefined,
        }))}
      />
    </Modal>
  );
};
