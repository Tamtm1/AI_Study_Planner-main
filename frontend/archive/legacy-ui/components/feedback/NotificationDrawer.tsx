import { BookOutlined, ClockCircleOutlined, RobotOutlined } from "@ant-design/icons";
import { Avatar, Drawer, Tag } from "antd";
import { DataList as List } from "@/components/ui/DataList";

interface NotificationItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  type: "ai" | "reminder" | "parent";
  read: boolean;
}

const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "1",
    title: "Nhắc nhở ôn tập SM-2",
    desc: "Đã đến chu kỳ 3 ngày ôn lại 15 từ vựng Tiếng Anh Unit 3 để tránh quên lãng.",
    time: "10 phút trước",
    type: "ai",
    read: false,
  },
  {
    id: "2",
    title: "Buổi tự học tối nay",
    desc: "19:30 - 20:30: Giải 5 bài toán phương trình bậc nhất (Môn Toán).",
    time: "1 giờ trước",
    type: "reminder",
    read: false,
  },
  {
    id: "3",
    title: "Cập nhật từ Phụ huynh",
    desc: "Ba đã thêm lịch học thêm bồi dưỡng Tiếng Anh vào tối Thứ Năm (17:45 - 19:15).",
    time: "Hôm qua",
    type: "parent",
    read: true,
  },
  {
    id: "4",
    title: "Khen ngợi từ Gemini AI",
    desc: "Chúc mừng em đã hoàn thành 100% mục tiêu tuần trước với chuỗi 5 ngày liên tục!",
    time: "2 ngày trước",
    type: "ai",
    read: true,
  },
];

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const NotificationDrawer = ({ open, onClose }: NotificationDrawerProps) => {
  return (
    <Drawer
      title="Thông Báo & Nhắc Nhở Học Tập"
      placement="right"
      width={380}
      open={open}
      onClose={onClose}
    >
      <List
        dataSource={MOCK_NOTIFICATIONS}
        renderItem={(item) => (
          <List.Item
            style={{
              padding: "12px 8px",
              backgroundColor: item.read ? "transparent" : "rgba(37, 99, 235, 0.04)",
              borderRadius: 8,
              marginBottom: 6,
            }}
          >
            <List.Item.Meta
              avatar={
                <Avatar
                  style={{
                    backgroundColor:
                      item.type === "ai" ? "#7C3AED" : item.type === "reminder" ? "#2563EB" : "#10B981",
                  }}
                  icon={
                    item.type === "ai" ? (
                      <RobotOutlined />
                    ) : item.type === "reminder" ? (
                      <ClockCircleOutlined />
                    ) : (
                      <BookOutlined />
                    )
                  }
                />
              }
              title={
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 13, fontWeight: item.read ? 500 : 700 }}>{item.title}</span>
                  {!item.read && <Tag color="processing" style={{ margin: 0, fontSize: 10 }}>Mới</Tag>}
                </div>
              }
              description={
                <div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>{item.desc}</div>
                  <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 4 }}>{item.time}</div>
                </div>
              }
            />
          </List.Item>
        )}
      />
    </Drawer>
  );
};
