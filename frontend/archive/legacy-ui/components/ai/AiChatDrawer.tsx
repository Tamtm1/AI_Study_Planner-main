import { AppButton } from "@/components/common/AppButton";
import { RobotOutlined, SendOutlined, UserOutlined } from "@ant-design/icons";
import { Avatar, Drawer, Input, Space, Tag } from "antd";
import { useState } from "react";

interface Message {
  id: string;
  sender: "ai" | "user";
  text: string;
  time: string;
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: "1",
    sender: "ai",
    text: "Chào em! Thầy là AI Tutor đồng hành cùng em. Tối nay em cần gợi ý thứ tự làm bài tập hay hỗ trợ giải bài môn nào?",
    time: "19:00",
  },
];

const SUGGESTIONS = [
  "Tối nay nên học môn nào trước?",
  "Giải thích định lý Py-ta-go hình học 8",
  "Cách nhớ từ vựng tiếng Anh theo SM-2",
  "Em thấy mệt quá, giảm tải bớt 1 môn được không?",
];

interface AiChatDrawerProps {
  open: boolean;
  onClose: () => void;
}

let messageCounter = 100;
const generateId = (prefix: string) => `${prefix}-${++messageCounter}`;

export const AiChatDrawer = ({ open, onClose }: AiChatDrawerProps) => {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [inputVal, setInputVal] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = (text?: string) => {
    const query = (text || inputVal).trim();
    if (!query) return;

    const userMsg: Message = {
      id: generateId("u"),
      sender: "user",
      text: query,
      time: "Vừa xong",
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal("");
    setIsTyping(true);

    setTimeout(() => {
      let replyText = "Thầy đã ghi nhận câu hỏi. Thầy khuyên em nên hoàn thành môn Toán trước vì độ khó cao, sau đó chuyển sang ôn từ vựng tiếng Anh nhé!";
      if (query.includes("Py-ta-go")) {
        replyText = "Trong tam giác vuông, bình phương cạnh huyền bằng tổng bình phương hai cạnh góc vuông: a² + b² = c². Ví dụ tam giác có 2 cạnh là 3 và 4 thì cạnh huyền là 5!";
      } else if (query.includes("mệt")) {
        replyText = "Sức khỏe là quan trọng nhất! Thầy đã tự động hoãn buổi tự học Tin học sang tối Thứ Bảy và rút ngắn buổi học tối nay còn 45 phút cho em.";
      }

      const aiMsg: Message = {
        id: generateId("ai"),
        sender: "ai",
        text: replyText,
        time: "Vừa xong",
      };
      setMessages((prev) => [...prev, aiMsg]);
      setIsTyping(false);
    }, 1000);
  };

  return (
    <Drawer
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar style={{ backgroundColor: "var(--color-primary)" }} icon={<RobotOutlined />} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Trợ Lý Gia Sư AI Gemini</div>
            <div style={{ fontSize: 11, color: "#10B981" }}>● Luôn sẵn sàng giải đáp 24/7</div>
          </div>
        </div>
      }
      placement="right"
      width={380}
      open={open}
      onClose={onClose}
    >
      <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "space-between" }}>
        <div style={{ overflowY: "auto", flex: 1, paddingRight: 4, display: "flex", flexDirection: "column", gap: 12 }}>
          {messages.map((m) => (
            <div
              key={m.id}
              style={{
                display: "flex",
                justifyContent: m.sender === "user" ? "flex-end" : "flex-start",
                gap: 8,
              }}
            >
              {m.sender === "ai" && <Avatar size="small" style={{ backgroundColor: "#2563EB", flexShrink: 0 }} icon={<RobotOutlined />} />}
              <div
                style={{
                  maxWidth: "80%",
                  padding: "10px 14px",
                  borderRadius: 12,
                  fontSize: 13,
                  backgroundColor: m.sender === "user" ? "var(--color-primary)" : "var(--bg-elevated)",
                  color: m.sender === "user" ? "#FFFFFF" : "var(--text-primary)",
                  border: m.sender === "ai" ? "1px solid var(--border-color)" : "none",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
                }}
              >
                <div>{m.text}</div>
                <div style={{ fontSize: 10, marginTop: 4, opacity: 0.7, textAlign: "right" }}>{m.time}</div>
              </div>
              {m.sender === "user" && <Avatar size="small" style={{ backgroundColor: "#10B981", flexShrink: 0 }} icon={<UserOutlined />} />}
            </div>
          ))}

          {isTyping && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--text-secondary)" }}>
              <Avatar size="small" style={{ backgroundColor: "#2563EB" }} icon={<RobotOutlined />} />
              <span>AI đang soạn câu trả lời...</span>
            </div>
          )}
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ marginBottom: 10, display: "flex", flexWrap: "wrap", gap: 6 }}>
            {SUGGESTIONS.map((s, idx) => (
              <Tag
                key={idx}
                onClick={() => handleSend(s)}
                style={{ cursor: "pointer", borderRadius: 12, padding: "2px 8px", fontSize: 11 }}
              >
                {s}
              </Tag>
            ))}
          </div>

          <Space orientation="horizontal" style={{ width: "100%" }}>
            <Input
              placeholder="Nhập câu hỏi học tập..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onPressEnter={() => handleSend()}
            />
            <AppButton variant="primary" icon={<SendOutlined />} onClick={() => handleSend()} />
          </Space>
        </div>
      </div>
    </Drawer>
  );
};
