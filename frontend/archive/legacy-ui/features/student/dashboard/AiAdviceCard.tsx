import React from "react";
import { Card, Typography } from "antd";
import { RobotOutlined } from "@ant-design/icons";

/**
 * AI Study Advisor Insight Card
 * Strictly < 200 lines.
 */
export const AiAdviceCard: React.FC = () => {
  return (
    <Card
      style={{
        borderRadius: 12,
        background: "linear-gradient(135deg, #f3e8ff 0%, #eef1fe 100%)",
        border: "1px solid #d8b4fe",
        marginBottom: 24,
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            background: "#7209b7",
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
            flexShrink: 0,
          }}
        >
          <RobotOutlined />
        </div>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Typography.Text strong style={{ fontSize: 15, color: "#4a044e" }}>
              Trợ Lý Học Tập AI (Gemini 1.5 Flash)
            </Typography.Text>
            <span style={{ fontSize: 11, background: "#7209b7", color: "#fff", padding: "1px 8px", borderRadius: 99 }}>
              Lời khuyên hôm nay
            </span>
          </div>
          <Typography.Paragraph style={{ margin: "6px 0 0 0", color: "#334155", fontSize: 13, lineHeight: 1.6 }}>
            💡 Dựa trên phân tích nhịp sinh học, bạn thường giải toán Hình học nhanh hơn 20% vào khung giờ <strong>19:30 - 20:30</strong>. Tối nay hãy ưu tiên hoàn thành bài tập <em>Định lý Ta-lét</em> trước khi chuyển sang luyện từ vựng Tiếng Anh nhé!
          </Typography.Paragraph>
        </div>
      </div>
    </Card>
  );
};
