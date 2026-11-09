import { AppButton } from "@/components/common/AppButton";
import { SubjectPicker } from "@/components/common/SubjectPicker";
import { AiProcessingModal } from "@/components/feedback/AiProcessingModal";
import { useMockStore } from "@/mock/store/mockStore";
import { ArrowLeftOutlined, ArrowRightOutlined, RobotOutlined } from "@ant-design/icons";
import { Form, Input, Modal, Radio, Slider, Steps, message } from "antd";
import { useState } from "react";

interface CreatePlanModalProps {
  open: boolean;
  onClose: () => void;
}

export const CreatePlanModal = ({ open, onClose }: CreatePlanModalProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(["Toán học", "Tiếng Anh", "Ngữ văn"]);
  const [weeklyHours, setWeeklyHours] = useState(14);
  const [planTitle, setPlanTitle] = useState("Kế hoạch bứt phá điểm số - Tháng 10/2026");
  const [strategy, setStrategy] = useState("smart_balance");
  const [isAiProcessing, setIsAiProcessing] = useState(false);

  const { createNewPlanWithAi } = useMockStore();

  const handleStartAi = () => {
    setIsAiProcessing(true);
  };

  const handleAiFinished = () => {
    setIsAiProcessing(false);
    createNewPlanWithAi(planTitle, selectedSubjects, weeklyHours);
    message.success("Kế hoạch học tập AI mới đã được thiết lập thành công!");
    setCurrentStep(0);
    onClose();
  };

  return (
    <>
      <Modal
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 16 }}>
            <RobotOutlined style={{ color: "var(--color-primary)" }} />
            <span>Tạo Kế Hoạch Học Tập Với Trợ Lý AI Gemini</span>
          </div>
        }
        open={open && !isAiProcessing}
        onCancel={onClose}
        width={680}
        footer={null}
        destroyOnClose
      >
        <Steps
          current={currentStep}
          size="small"
          style={{ margin: "16px 0 24px 0" }}
          items={[
            { title: "Môn học mục tiêu" },
            { title: "Quỹ thời gian" },
            { title: "Chiến lược ôn thi" },
          ]}
        />

        {currentStep === 0 && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontWeight: 600, marginBottom: 6, fontSize: 13 }}>
                Tên kế hoạch học tập:
              </label>
              <Input
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                placeholder="VD: Kế hoạch ôn thi giữa kỳ I..."
              />
            </div>

            <label style={{ display: "block", fontWeight: 600, marginBottom: 8, fontSize: 13 }}>
              Chọn các môn cần AI lập lịch tự học ({selectedSubjects.length} môn đã chọn):
            </label>
            <SubjectPicker selected={selectedSubjects} onChange={setSelectedSubjects} />
          </div>
        )}

        {currentStep === 1 && (
          <div>
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>Tổng số giờ tự học ngoài giờ mỗi tuần:</span>
                <span style={{ fontWeight: 700, color: "var(--color-primary)", fontSize: 15 }}>{weeklyHours} giờ/tuần (~{Math.round((weeklyHours / 7) * 10) / 10}h/ngày)</span>
              </div>
              <Slider
                min={7}
                max={28}
                step={1}
                value={weeklyHours}
                onChange={(val) => setWeeklyHours(val)}
                marks={{ 7: "7h", 14: "14h (Chuẩn)", 21: "21h (Tăng tốc)", 28: "28h" }}
              />
            </div>

            <Form layout="vertical">
              <Form.Item label="Khung giờ ưu tiên tự học mỗi tối">
                <Radio.Group defaultValue="19:30" buttonStyle="solid">
                  <Radio.Button value="19:00">19:00 - 21:00</Radio.Button>
                  <Radio.Button value="19:30">19:30 - 21:30</Radio.Button>
                  <Radio.Button value="20:00">20:00 - 22:00</Radio.Button>
                </Radio.Group>
              </Form.Item>
            </Form>
          </div>
        )}

        {currentStep === 2 && (
          <div>
            <label style={{ display: "block", fontWeight: 600, marginBottom: 12, fontSize: 13 }}>
              Chiến lược AI cá nhân hóa theo thuật toán SM-2 & OR-Tools:
            </label>
            <Radio.Group
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
              style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%" }}
            >
              <Radio.Button value="smart_balance" style={{ height: "auto", padding: "12px 14px", borderRadius: 8 }}>
                <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>Cân bằng toàn diện (Khuyên dùng)</div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>Tự động bù đắp môn yếu và duy trì các môn đã đạt điểm giỏi</div>
              </Radio.Button>
              <Radio.Button value="exam_boost" style={{ height: "auto", padding: "12px 14px", borderRadius: 8 }}>
                <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>Tăng tốc ôn thi (Luyện đề cao độ)</div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>Tập trung 60% thời lượng cho làm đề thi và giải bài tập nâng cao</div>
              </Radio.Button>
              <Radio.Button value="sm2_spaced" style={{ height: "auto", padding: "12px 14px", borderRadius: 8 }}>
                <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>Spaced Repetition (Chống quên kiến thức)</div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>Lặp lại ngắt quãng SM-2 1, 3, 6 ngày để khắc sâu trí nhớ dài hạn</div>
              </Radio.Button>
            </Radio.Group>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24, paddingTop: 16, borderTop: "1px solid var(--border-color)" }}>
          {currentStep > 0 ? (
            <AppButton icon={<ArrowLeftOutlined />} onClick={() => setCurrentStep((prev) => prev - 1)}>
              Quay lại
            </AppButton>
          ) : <div />}

          {currentStep < 2 ? (
            <AppButton variant="primary" icon={<ArrowRightOutlined />} onClick={() => setCurrentStep((prev) => prev + 1)}>
              Tiếp tục
            </AppButton>
          ) : (
            <AppButton variant="primary" icon={<RobotOutlined />} onClick={handleStartAi}>
              Bắt đầu tạo lịch với AI
            </AppButton>
          )}
        </div>
      </Modal>

      <AiProcessingModal open={isAiProcessing} onFinish={handleAiFinished} />
    </>
  );
};
