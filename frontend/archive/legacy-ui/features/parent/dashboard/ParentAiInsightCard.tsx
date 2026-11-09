import React from "react";
import { Alert, Card } from "antd";
import { AlertFilled, CheckCircleFilled, RobotOutlined } from "@ant-design/icons";

/**
 * AI Insight & Early Warning Card for Parents
 * Strictly < 200 lines.
 */
export const ParentAiInsightCard: React.FC = () => {
  return (
    <Card
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <RobotOutlined style={{ color: "#7209b7" }} />
          <span>Báo Cáo Phân Tích Thông Minh từ AI Gemini</span>
        </div>
      }
      style={{ borderRadius: 12, border: "1px solid #eef0f6", marginBottom: 24 }}
    >
      <Alert
        message="Phát hiện học lệch môn nhẹ"
        description="Minh Khôi đang dành nhiều thời gian hơn cho Toán học (41%) và ít hơn 15% thời gian cho môn Ngữ văn so với kế hoạch ban đầu. Hãy nhắc con dành thêm 45 phút vào chiều Thứ Bảy để xem lại văn học hiện thực."
        type="warning"
        showIcon
        icon={<AlertFilled style={{ color: "#f7b731" }} />}
        style={{ borderRadius: 8, marginBottom: 14 }}
      />

      <Alert
        message="Điểm sáng tuần qua"
        description="Minh Khôi duy trì chuỗi 12 ngày tự giác bật Pomodoro học tập đúng 19:30 mà không cần phụ huynh nhắc nhở. Khả năng ghi nhớ từ vựng Tiếng Anh theo thuật toán SM-2 đạt 88%."
        type="success"
        showIcon
        icon={<CheckCircleFilled style={{ color: "#2dc653" }} />}
        style={{ borderRadius: 8 }}
      />
    </Card>
  );
};
