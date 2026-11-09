import React from "react";
import { Card } from "antd";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { mockSubjectDistributionData } from "@/mock/data/mockAnalytics";

/**
 * Subject Distribution Donut Chart (Detecting Learning Imbalance)
 * Strictly < 200 lines.
 */
export const SubjectDonutChart: React.FC = () => {
  return (
    <Card
      title="🥧 Tỉ Trọng Phân Bổ Môn Học (Phát hiện học lệch)"
      style={{ borderRadius: 12, border: "1px solid #eef0f6", marginBottom: 24 }}
    >
      <div style={{ height: 260, width: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={mockSubjectDistributionData}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={5}
              dataKey="hours"
              nameKey="name"
            >
              {mockSubjectDistributionData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: any, name: any, item: any) => [
                `${value} giờ (${item.payload.percentage}%)`,
                name,
              ]}
              contentStyle={{
                backgroundColor: "#ffffff",
                borderRadius: 8,
                border: "1px solid #e2e8f0",
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
