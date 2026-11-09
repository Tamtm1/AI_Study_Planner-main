import React from "react";
import { Card, Col, Popconfirm, Row, Tag, message } from "antd";
import { DeleteOutlined, EnvironmentOutlined, UserOutlined } from "@ant-design/icons";
import { useMockStore } from "@/mock/store/mockStore";
import { AppButton } from "@/components/common/AppButton";

interface ExtraClassesListProps {
  onOpenAddModal: () => void;
}

const dayLabels: Record<string, string> = {
  monday: "Thứ Hai",
  tuesday: "Thứ Ba",
  wednesday: "Thứ Tư",
  thursday: "Thứ Năm",
  friday: "Thứ Sáu",
  saturday: "Thứ Bảy",
  sunday: "Chủ Nhật",
};

/**
 * Extra Tutoring Classes List Component
 * Strictly < 200 lines.
 */
export const ExtraClassesList: React.FC<ExtraClassesListProps> = ({ onOpenAddModal }) => {
  const { extraClasses, deleteExtraClass } = useMockStore();

  const handleDelete = (id: string) => {
    deleteExtraClass(id);
    message.success("Đã xóa lịch học thêm!");
  };

  return (
    <Card
      title="🎓 Lớp Học Thêm & Luyện Thi Ngoài Giờ"
      extra={
        <AppButton variant="primary" onClick={onOpenAddModal}>
          + Thêm lớp học thêm
        </AppButton>
      }
      style={{ borderRadius: 12, border: "1px solid #eef0f6", marginBottom: 24 }}
    >
      <Row gutter={[16, 16]}>
        {extraClasses.map((item) => (
          <Col xs={24} md={8} key={item.id}>
            <div
              style={{
                border: "1px solid #eef0f6",
                borderRadius: 10,
                padding: "16px",
                background: "#ffffff",
                boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <Tag color="cyan" style={{ fontWeight: 600 }}>
                    {dayLabels[item.dayOfWeek]} ({item.startTime} - {item.endTime})
                  </Tag>
                  <Popconfirm
                    title="Xóa lớp học thêm này?"
                    description="AI sẽ giải phóng khung giờ này để xếp lịch tự học."
                    onConfirm={() => handleDelete(item.id)}
                    okText="Xóa"
                    cancelText="Hủy"
                  >
                    <AppButton size="small" variant="text" icon={<DeleteOutlined style={{ color: "#e63946" }} />} />
                  </Popconfirm>
                </div>
                <div style={{ fontWeight: 700, fontSize: 15, color: "#1e293b", marginTop: 8 }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 6 }}>
                  <UserOutlined style={{ marginRight: 6 }} />
                  {item.teacherName}
                </div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                  <EnvironmentOutlined style={{ marginRight: 6 }} />
                  {item.location}
                </div>
              </div>
              <div style={{ marginTop: 12, paddingTop: 8, borderTop: "1px dashed #f1f5f9", fontSize: 11, color: "#94a3b8" }}>
                🔒 Khung giờ cố định đã được AI bảo lưu
              </div>
            </div>
          </Col>
        ))}
      </Row>
    </Card>
  );
};
