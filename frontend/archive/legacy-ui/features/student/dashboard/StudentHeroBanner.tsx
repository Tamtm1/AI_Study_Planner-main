import React from "react";
import { Avatar, Typography } from "antd";
import { FireFilled } from "@ant-design/icons";
import { useAuthStore } from "@/features/auth/store/authStore";

/**
 * Student Hero Banner with Personalized Greeting and Daily Motivation
 * Strictly < 200 lines.
 */
export const StudentHeroBanner: React.FC = () => {
  const { user } = useAuthStore();

  return (
    <div
      style={{
        background: "linear-gradient(135deg, #4361ee 0%, #3a0ca3 100%)",
        borderRadius: 14,
        padding: "24px 28px",
        color: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 24,
        flexWrap: "wrap",
        gap: 16,
        boxShadow: "0 10px 25px rgba(67, 97, 238, 0.2)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Avatar
          size={56}
          src={user?.avatarUrl}
          style={{ border: "2px solid rgba(255,255,255,0.8)", backgroundColor: "#7209b7" }}
        />
        <div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.8)", fontWeight: 500 }}>
            Xin chào buổi chiều,
          </div>
          <Typography.Title level={3} style={{ color: "#ffffff", margin: 0, fontWeight: 700 }}>
            {user?.fullName || "Nguyễn Minh Khôi"} 👋
          </Typography.Title>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.9)", marginTop: 2 }}>
            Học sinh Lớp 8A2 — THCS Lê Quý Đôn | Mục tiêu: Đạt 8.5+ Toán Giữa Kỳ I
          </div>
        </div>
      </div>

      <div
        style={{
          background: "rgba(255, 255, 255, 0.15)",
          backdropFilter: "blur(8px)",
          padding: "10px 18px",
          borderRadius: 12,
          display: "flex",
          alignItems: "center",
          gap: 12,
          border: "1px solid rgba(255,255,255,0.2)",
        }}
      >
        <FireFilled style={{ fontSize: 28, color: "#f7b731" }} />
        <div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.8)", fontWeight: 600, textTransform: "uppercase" }}>
            Chuỗi học tập
          </div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>12 Ngày liên tiếp! 🔥</div>
        </div>
      </div>
    </div>
  );
};
