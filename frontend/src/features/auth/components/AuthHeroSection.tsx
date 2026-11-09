import React from "react";
import { Typography } from "antd";
import { CheckCircleFilled, RocketOutlined } from "@ant-design/icons";

/**
 * Brand Hero Showcase Section for Auth Pages
 * Restored from reference commit 6f8914e.
 */
export const AuthHeroSection: React.FC = () => {
  const benefits = [
    "Lập lịch học theo mục tiêu, giờ rảnh và kết quả học tập",
    "Trợ lý Gemini hỗ trợ giải thích khi được bật",
    "Lên lịch ôn tập dựa trên bài làm và kết quả ôn lại",
    "Cổng kết nối đồng hành mật thiết giữa Phụ huynh và Con em",
  ];

  return (
    <aside className="auth-hero">
      <div>
        <div className="auth-hero-badge">
          <RocketOutlined style={{ fontSize: 16 }} />
          <span>C2SE.20 — Đại học Duy Tân</span>
        </div>
        <Typography.Title level={2} className="auth-hero-title">
          Hệ Thống Lập Kế Hoạch Học Tập Thông Minh Dành Cho Học Sinh THCS
        </Typography.Title>
        <Typography.Paragraph className="auth-hero-desc">
          Xây dựng thói quen tự học với kế hoạch vừa sức, bài học tương tác và phản hồi từ kết quả thực hành.
        </Typography.Paragraph>
      </div>

      <div className="auth-hero-benefits">
        {benefits.map((text, idx) => (
          <div key={idx} className="auth-benefit-item">
            <CheckCircleFilled style={{ color: "#4cc9f0", fontSize: 16 }} />
            <span>{text}</span>
          </div>
        ))}
      </div>

      <div className="auth-hero-footer">
        © 2026 AI-driven Personalization System. All rights reserved.
      </div>
    </aside>
  );
};
