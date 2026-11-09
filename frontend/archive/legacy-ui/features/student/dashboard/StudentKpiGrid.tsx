import React from "react";
import { Col, Row } from "antd";
import {
  CheckCircleFilled,
  ClockCircleFilled,
  FireFilled,
  ThunderboltFilled,
} from "@ant-design/icons";
import { StatCard } from "@/components/common/StatCard";
import { useMockStore } from "@/mock/store/mockStore";

/**
 * Student Dashboard KPI Grid
 * Strictly < 200 lines.
 */
export const StudentKpiGrid: React.FC = () => {
  const { tasks, plan } = useMockStore();

  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const reviewCount = tasks.filter((t) => t.taskType === "review" && t.status !== "completed").length;

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
      <Col xs={24} sm={12} lg={6}>
        <StatCard
          title="Chuỗi ngày tự giác"
          value={12}
          suffix="ngày"
          icon={<FireFilled style={{ color: "#f7b731" }} />}
          iconBgColor="#fef7e6"
          trendText="Kỷ lục cao nhất từ đầu năm"
          trendPositive={true}
        />
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <StatCard
          title="Bài học đã hoàn thành"
          value={`${completedCount}/${tasks.length}`}
          suffix="bài"
          icon={<CheckCircleFilled style={{ color: "#2dc653" }} />}
          iconBgColor="#e8f9ed"
          subtitle={`Đạt ${Math.round((completedCount / tasks.length) * 100)}% kế hoạch`}
        />
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <StatCard
          title="Thời gian tự học tuần"
          value={plan.completedHours}
          suffix={`/ ${plan.totalPlannedHours}h`}
          icon={<ClockCircleFilled style={{ color: "#4361ee" }} />}
          iconBgColor="#eef1fe"
          trendText="+2.5h so với tuần trước"
          trendPositive={true}
        />
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <StatCard
          title="Ôn tập ngắt quãng SM-2"
          value={reviewCount}
          suffix="bài cần ôn"
          icon={<ThunderboltFilled style={{ color: "#7209b7" }} />}
          iconBgColor="#f3e8ff"
          subtitle="Ghi nhớ dài hạn chống quên"
        />
      </Col>
    </Row>
  );
};
