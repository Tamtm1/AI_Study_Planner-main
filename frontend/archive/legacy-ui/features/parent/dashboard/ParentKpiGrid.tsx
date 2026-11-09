import React from "react";
import { Col, Row } from "antd";
import {
  CheckCircleFilled,
  ClockCircleFilled,
  HeartFilled,
  TrophyFilled,
} from "@ant-design/icons";
import { StatCard } from "@/components/common/StatCard";
import { useMockStore } from "@/mock/store/mockStore";

/**
 * Parent Dashboard KPI Metrics
 * Strictly < 200 lines.
 */
export const ParentKpiGrid: React.FC = () => {
  const { goals, plan } = useMockStore();

  const completedGoals = goals.filter((g) => g.status === "completed").length;

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
      <Col xs={24} sm={12} lg={6}>
        <StatCard
          title="Tỉ lệ tự giác hoàn thành"
          value="88"
          suffix="%"
          icon={<CheckCircleFilled style={{ color: "#2dc653" }} />}
          iconBgColor="#e8f9ed"
          trendText="+6% so với tháng trước"
          trendPositive={true}
        />
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <StatCard
          title="Thời lượng học tích lũy"
          value={plan.completedHours}
          suffix="giờ"
          icon={<ClockCircleFilled style={{ color: "#4361ee" }} />}
          iconBgColor="#eef1fe"
          subtitle="Đạt chỉ tiêu 2h/ngày"
        />
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <StatCard
          title="Mục tiêu đã đạt"
          value={`${completedGoals}/${goals.length}`}
          suffix="mục tiêu"
          icon={<TrophyFilled style={{ color: "#f7b731" }} />}
          iconBgColor="#fef7e6"
          trendText="Vượt kỳ vọng môn Toán"
          trendPositive={true}
        />
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <StatCard
          title="Chỉ số cân bằng & Sức khỏe"
          value="Tốt"
          icon={<HeartFilled style={{ color: "#e63946" }} />}
          iconBgColor="#fdebed"
          subtitle="Không có dấu hiệu quá tải"
        />
      </Col>
    </Row>
  );
};
