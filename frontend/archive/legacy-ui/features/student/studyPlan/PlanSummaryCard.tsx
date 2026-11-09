import { AppButton } from "@/components/common/AppButton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useMockStore } from "@/mock/store/mockStore";
import { PlusCircleOutlined, RobotOutlined, SyncOutlined } from "@ant-design/icons";
import { Card, Progress, Typography, message } from "antd";
import { useState } from "react";
import { AddCustomTaskModal } from "./AddCustomTaskModal";
import { CreatePlanModal } from "./CreatePlanModal";

export const PlanSummaryCard = () => {
  const { plan } = useMockStore();
  const [generating, setGenerating] = useState<boolean>(false);
  const [openCreatePlan, setOpenCreatePlan] = useState<boolean>(false);
  const [openAddTask, setOpenAddTask] = useState<boolean>(false);

  const handleRegenerate = () => {
    setGenerating(true);
    setTimeout(() => {
      setGenerating(false);
      message.success("Mô hình AI Gemini đã tái tối ưu hóa lộ trình học theo tiến độ thực tế!");
    }, 1200);
  };

  const progress = Math.round((plan.completedHours / plan.totalPlannedHours) * 100);

  return (
    <>
      <Card style={{ borderRadius: 12, border: "1px solid var(--border-color)", marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Typography.Title level={4} style={{ margin: 0, fontWeight: 700 }}>
                {plan.title}
              </Typography.Title>
              <StatusBadge status={plan.status} />
            </div>
            <Typography.Text type="secondary" style={{ fontSize: 13, marginTop: 4, display: "block" }}>
              🎯 Mục tiêu liên kết: <strong>{plan.targetGoalTitle}</strong> ({plan.startDate} → {plan.endDate})
            </Typography.Text>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <AppButton icon={<PlusCircleOutlined />} onClick={() => setOpenAddTask(true)}>
              + Thêm buổi tự học
            </AppButton>
            <AppButton variant="primary" icon={<RobotOutlined />} onClick={() => setOpenCreatePlan(true)}>
              + Tạo kế hoạch AI mới
            </AppButton>
            <AppButton
              variant="gradient"
              icon={<SyncOutlined spin={generating} />}
              loading={generating}
              onClick={handleRegenerate}
            >
              Tối ưu lại
            </AppButton>
          </div>
        </div>

        <div style={{ marginTop: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 13, fontWeight: 600 }}>
            <span>Tiến độ kế hoạch tổng thể: {progress}%</span>
            <span style={{ color: "var(--color-primary)" }}>
              {plan.completedHours}h / {plan.totalPlannedHours}h
            </span>
          </div>
          <Progress percent={progress} strokeColor="var(--color-primary)" status="active" />
        </div>

        <div
          style={{
            marginTop: 16,
            background: "var(--bg-elevated)",
            padding: "12px 16px",
            borderRadius: 8,
            borderLeft: "4px solid #7209b7",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#7209b7" }}>
            <RobotOutlined /> Ghi chú phân tích từ Google Gemini AI:
          </div>
          <Typography.Paragraph style={{ margin: "4px 0 0 0", fontSize: 12.5, color: "var(--text-secondary)" }}>
            {plan.generationNotes}
          </Typography.Paragraph>
        </div>
      </Card>

      <CreatePlanModal open={openCreatePlan} onClose={() => setOpenCreatePlan(false)} />
      <AddCustomTaskModal open={openAddTask} onClose={() => setOpenAddTask(false)} />
    </>
  );
};
