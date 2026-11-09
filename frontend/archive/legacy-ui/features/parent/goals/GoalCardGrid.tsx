import React from "react";
import { Card, Col, Popconfirm, Progress, Row, Tag, Typography, message } from "antd";
import { CalendarOutlined, DeleteOutlined } from "@ant-design/icons";
import { useMockStore } from "@/mock/store/mockStore";
import { PriorityBadge } from "@/components/common/PriorityBadge";
import { StatusBadge } from "@/components/common/StatusBadge";
import { AppButton } from "@/components/common/AppButton";

interface GoalCardGridProps {
  onOpenCreateModal: () => void;
}

/**
 * Learning Goals Card Grid View for Parents
 * Strictly < 200 lines.
 */
export const GoalCardGrid: React.FC<GoalCardGridProps> = ({ onOpenCreateModal }) => {
  const { goals, deleteGoal } = useMockStore();

  const handleDelete = (id: string) => {
    deleteGoal(id);
    message.success("Đã xóa mục tiêu học tập!");
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <Typography.Title level={4} style={{ margin: 0, fontWeight: 700 }}>
            🎯 Mục Tiêu Rèn Luyện & Kỳ Vọng Của Con
          </Typography.Title>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            Các mục tiêu học sinh và cha mẹ cùng cam kết thực hiện trong học kỳ
          </Typography.Text>
        </div>
        <AppButton variant="gradient" onClick={onOpenCreateModal}>
          + Thiết lập mục tiêu mới
        </AppButton>
      </div>

      <Row gutter={[16, 16]}>
        {goals.map((g) => (
          <Col xs={24} md={12} key={g.id}>
            <Card
              style={{
                borderRadius: 12,
                border: "1px solid #eef0f6",
                boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div>
                    <Tag color="blue" style={{ marginBottom: 6 }}>{g.subject}</Tag>
                    <Typography.Title level={5} style={{ margin: 0, fontWeight: 700 }}>
                      {g.title}
                    </Typography.Title>
                  </div>
                  <Popconfirm
                    title="Xóa mục tiêu này?"
                    onConfirm={() => handleDelete(g.id)}
                    okText="Xóa"
                    cancelText="Hủy"
                  >
                    <AppButton size="small" variant="text" icon={<DeleteOutlined style={{ color: "#e63946" }} />} />
                  </Popconfirm>
                </div>

                {g.description && (
                  <Typography.Paragraph type="secondary" style={{ fontSize: 12.5, marginTop: 8, marginBottom: 12 }}>
                    {g.description}
                  </Typography.Paragraph>
                )}

                <div style={{ marginTop: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                    <span style={{ color: "#64748b" }}>Tiến độ tích lũy:</span>
                    <span style={{ fontWeight: 700 }}>{g.progressPercent}%</span>
                  </div>
                  <Progress percent={g.progressPercent} strokeColor="#4361ee" size="small" />
                </div>
              </div>

              <div
                style={{
                  marginTop: 16,
                  paddingTop: 12,
                  borderTop: "1px solid #f1f5f9",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 12,
                  color: "#64748b",
                }}
              >
                <span>
                  <CalendarOutlined style={{ marginRight: 4 }} />
                  Hạn chót: <strong>{g.targetDate}</strong>
                </span>
                <div style={{ display: "flex", gap: 6 }}>
                  <PriorityBadge priority={g.priority} />
                  <StatusBadge status={g.status} />
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
};
