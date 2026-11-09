import React from "react";
import { Card } from "antd";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { mockDailyStudyData } from "@/mock/data/mockAnalytics";

/**
 * Planned vs Actual Hours Comparison Chart
 * Strictly < 200 lines.
 */
export const PlannedVsActualChart: React.FC = () => {
  return (
    <Card
      title="⏱️ Thời Gian Học Thực Tế vs Mục Tiêu (Giờ/Ngày)"
      style={{ borderRadius: 12, border: "1px solid #eef0f6", marginBottom: 24 }}
    >
      <div style={{ height: 260, width: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={mockDailyStudyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="day" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} unit="h" />
            <Tooltip
              contentStyle={{
                backgroundColor: "#ffffff",
                borderRadius: 8,
                border: "1px solid #e2e8f0",
                boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
            <Bar dataKey="actualHours" name="Giờ thực tế" fill="#2dc653" radius={[6, 6, 0, 0]} />
            <Bar dataKey="targetHours" name="Mục tiêu cha mẹ đặt" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
