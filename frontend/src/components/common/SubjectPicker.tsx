import {
  BookOutlined,
  CalculatorOutlined,
  CodeOutlined,
  CompassOutlined,
  ExperimentOutlined,
  GlobalOutlined,
} from "@ant-design/icons";
import { Checkbox, Tag } from "antd";
import type { JSX } from "react";

export interface SubjectOption {
  id: string;
  name: string;
  icon: JSX.Element;
  color: string;
  accentBg: string;
  badge: string;
}

const AVAILABLE_SUBJECTS: SubjectOption[] = [
  { id: "Toán học", name: "Toán học", icon: <CalculatorOutlined />, color: "#2563EB", accentBg: "#EFF6FF", badge: "Ưu tiên cao" },
  { id: "Tiếng Anh", name: "Tiếng Anh", icon: <GlobalOutlined />, color: "#0D9488", accentBg: "#CCFBF1", badge: "Ôn từ vựng" },
  { id: "Ngữ văn", name: "Ngữ văn", icon: <BookOutlined />, color: "#7C3AED", accentBg: "#EDE9FE", badge: "Cần cải thiện" },
  { id: "KHTN (Lý/Hóa/Sinh)", name: "KHTN (Lý/Hóa/Sinh)", icon: <ExperimentOutlined />, color: "#059669", accentBg: "#D1FAE5", badge: "Thực hành" },
  { id: "Lịch sử & Địa lý", name: "Lịch sử & Địa lý", icon: <CompassOutlined />, color: "#D97706", accentBg: "#FEF3C7", badge: "Ghi nhớ" },
  { id: "Tin học", name: "Tin học", icon: <CodeOutlined />, color: "#4F46E5", accentBg: "#E0E7FF", badge: "Lập trình" },
];

interface SubjectPickerProps {
  selected: string[];
  onChange: (selected: string[]) => void;
}

export const SubjectPicker = ({ selected, onChange }: SubjectPickerProps) => {
  const toggleSubject = (name: string) => {
    if (selected.includes(name)) {
      if (selected.length === 1) return; // keep at least 1
      onChange(selected.filter((s) => s !== name));
    } else {
      onChange([...selected, name]);
    }
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
      {AVAILABLE_SUBJECTS.map((sub) => {
        const isSelected = selected.includes(sub.name);
        return (
          <div
            key={sub.id}
            onClick={() => toggleSubject(sub.name)}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 14px",
              borderRadius: 12,
              border: `1.5px solid ${isSelected ? sub.color : "var(--border-color)"}`,
              backgroundColor: isSelected ? sub.accentBg : "var(--bg-elevated)",
              cursor: "pointer",
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              boxShadow: isSelected ? "0 4px 12px rgba(37, 99, 235, 0.12)" : "none",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  backgroundColor: sub.color,
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 16,
                }}
              >
                {sub.icon}
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13, color: "var(--text-primary)" }}>{sub.name}</div>
                <Tag color={isSelected ? "blue" : "default"} style={{ margin: "2px 0 0 0", fontSize: 10, lineHeight: "16px" }}>
                  {sub.badge}
                </Tag>
              </div>
            </div>
            <Checkbox checked={isSelected} />
          </div>
        );
      })}
    </div>
  );
};
