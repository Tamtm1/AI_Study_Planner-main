import React from "react";
import { Card, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useMockStore } from "@/mock/store/mockStore";
import type { TimetableSlot } from "@/types";

const dayLabels: Record<string, string> = {
  monday: "Thứ Hai",
  tuesday: "Thứ Ba",
  wednesday: "Thứ Tư",
  thursday: "Thứ Năm",
  friday: "Thứ Sáu",
};

/**
 * School Timetable Grid Table for Parents
 * Strictly < 200 lines.
 */
export const SchoolScheduleTable: React.FC = () => {
  const { schoolSchedule } = useMockStore();

  const columns: ColumnsType<TimetableSlot> = [
    {
      title: "Thứ",
      dataIndex: "dayOfWeek",
      key: "dayOfWeek",
      width: 120,
      render: (day: string) => <strong>{dayLabels[day] || day}</strong>,
    },
    {
      title: "Tiết",
      dataIndex: "period",
      key: "period",
      width: 80,
      render: (p: number) => `Tiết ${p}`,
    },
    {
      title: "Thời gian",
      key: "time",
      width: 140,
      render: (_, record) => `${record.startTime} - ${record.endTime}`,
    },
    {
      title: "Môn học trường",
      dataIndex: "subject",
      key: "subject",
      render: (sub: string) => <Tag color="blue">{sub}</Tag>,
    },
  ];

  return (
    <Card
      title="🏫 Thời Khóa Biểu Chính Khóa (THCS Lê Quý Đôn)"
      style={{ borderRadius: 12, border: "1px solid #eef0f6", marginBottom: 24 }}
    >
      <Table
        columns={columns}
        dataSource={schoolSchedule}
        rowKey="id"
        pagination={{ pageSize: 5 }}
        size="middle"
      />
    </Card>
  );
};
