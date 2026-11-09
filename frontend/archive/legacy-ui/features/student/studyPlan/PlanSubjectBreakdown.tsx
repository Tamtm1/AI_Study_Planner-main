import React from "react";
import { Card, Col, Progress, Row } from "antd";
import { useMockStore } from "@/mock/store/mockStore";

/**
 * Subject Breakdown Cards for Study Plan
 * Strictly < 200 lines.
 */
export const PlanSubjectBreakdown: React.FC = () => {
  const { plan } = useMockStore();

  return (
    <Card
      title="📚 Phân Bổ Thời Gian Theo Môn Học"
      style={{ borderRadius: 12, border: "1px solid #eef0f6", marginBottom: 24 }}
    >
      <Row gutter={[16, 16]}>
        {plan.subjects.map((subj) => {
          const percent = Math.round((subj.completedHours / subj.totalHours) * 100);

          return (
            <Col xs={24} sm={12} lg={6} key={subj.subject}>
              <div
                style={{
                  border: "1px solid #eef0f6",
                  borderRadius: 10,
                  padding: 16,
                  background: "#ffffff",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 700, fontSize: 14, color: subj.color }}>
                    {subj.subject}
                  </span>
                  <span style={{ fontSize: 12, color: "#64748b" }}>{subj.taskCount} bài học</span>
                </div>
                <div style={{ margin: "12px 0 6px 0", display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <span style={{ color: "#64748b" }}>Đã học:</span>
                  <span style={{ fontWeight: 600 }}>{subj.completedHours}h / {subj.totalHours}h</span>
                </div>
                <Progress percent={percent} strokeColor={subj.color} size="small" />
              </div>
            </Col>
          );
        })}
      </Row>
    </Card>
  );
};
