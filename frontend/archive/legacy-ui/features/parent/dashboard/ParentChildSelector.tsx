import React from "react";
import { Avatar, Card, Radio, Typography } from "antd";
import { mockChildrenList } from "@/mock/data/mockUsers";

interface ParentChildSelectorProps {
  selectedChildId: string;
  onSelectChild: (id: string) => void;
}

/**
 * Child Selector Component for Parent Portal
 * Strictly < 200 lines.
 */
export const ParentChildSelector: React.FC<ParentChildSelectorProps> = ({
  selectedChildId,
  onSelectChild,
}) => {
  return (
    <Card style={{ borderRadius: 12, border: "1px solid #eef0f6", marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div>
          <Typography.Title level={4} style={{ margin: 0, fontWeight: 700 }}>
            👨‍👩‍👧 Giám Sát Học Tập Con Em
          </Typography.Title>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            Theo dõi tiến độ, thời khóa biểu và can thiệp kịp thời cùng trợ lý AI
          </Typography.Text>
        </div>

        <Radio.Group
          value={selectedChildId}
          onChange={(e) => onSelectChild(e.target.value)}
          buttonStyle="solid"
        >
          {mockChildrenList.map((child) => (
            <Radio.Button key={child.id} value={child.id} style={{ height: "auto", padding: "6px 16px" }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Avatar size="small" src={child.avatarUrl} />
                <div style={{ textAlign: "left", lineHeight: 1.2 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{child.fullName}</div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>{child.grade === 8 ? "Lớp 8A2" : "Lớp 6C1"}</div>
                </div>
              </div>
            </Radio.Button>
          ))}
        </Radio.Group>
      </div>
    </Card>
  );
};
