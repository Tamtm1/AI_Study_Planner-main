import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Empty, Segmented, Space, Tag, Tooltip } from "antd";
import {
  CalendarOutlined,
  ClockCircleOutlined,
  CoffeeOutlined,
  MoonOutlined,
  ReadOutlined,
  TableOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import {
  plannerInputsApi,
  type ScheduleKind,
  type TimeSlot,
} from "../api/plannerInputsApi";
import { LoadingState } from "@/components/ui/LoadingState";

const weekdays = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"];
const weekdayShort = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

interface UnifiedEvent {
  id: string;
  kind: ScheduleKind | "sleep";
  kindLabel: string;
  weekday: number;
  start_time: string;
  end_time: string;
  title: string;
  subtitle?: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

const kindConfig: Record<
  ScheduleKind | "sleep",
  { label: string; color: string; bgColor: string; borderColor: string; tagColor: string }
> = {
  "school-schedule": {
    label: "Ở trường",
    color: "#1d4ed8",
    bgColor: "#eff6ff",
    borderColor: "#bfdbfe",
    tagColor: "blue",
  },
  "extra-classes": {
    label: "Học thêm",
    color: "#b45309",
    bgColor: "#fffbeb",
    borderColor: "#fde68a",
    tagColor: "orange",
  },
  availability: {
    label: "Giờ tự học",
    color: "#15803d",
    bgColor: "#f0fdf4",
    borderColor: "#bbf7d0",
    tagColor: "green",
  },
  "blocked-times": {
    label: "Ăn & Sinh hoạt",
    color: "#6b21a8",
    bgColor: "#faf5ff",
    borderColor: "#e9d5ff",
    tagColor: "purple",
  },
  sleep: {
    label: "Giấc ngủ",
    color: "#3730a3",
    bgColor: "#eef2ff",
    borderColor: "#c7d2fe",
    tagColor: "geekblue",
  },
};

interface MasterScheduleViewProps {
  studentId: string;
  onNavigateTab?: (kind: ScheduleKind) => void;
}

export function MasterScheduleView({ studentId, onNavigateTab }: MasterScheduleViewProps) {
  const [viewMode, setViewMode] = useState<"timeline" | "matrix">("timeline");
  const [selectedDay, setSelectedDay] = useState<string | number>("all");

  const schoolQuery = useQuery({
    queryKey: ["schedule", studentId, "school-schedule"],
    queryFn: () => plannerInputsApi.slots(studentId, "school-schedule"),
  });
  const extraQuery = useQuery({
    queryKey: ["schedule", studentId, "extra-classes"],
    queryFn: () => plannerInputsApi.slots(studentId, "extra-classes"),
  });
  const availQuery = useQuery({
    queryKey: ["schedule", studentId, "availability"],
    queryFn: () => plannerInputsApi.slots(studentId, "availability"),
  });
  const blockedQuery = useQuery({
    queryKey: ["schedule", studentId, "blocked-times"],
    queryFn: () => plannerInputsApi.slots(studentId, "blocked-times"),
  });
  const settingsQuery = useQuery({
    queryKey: ["settings", studentId],
    queryFn: () => plannerInputsApi.settings(studentId),
  });

  const isLoading =
    schoolQuery.isLoading ||
    extraQuery.isLoading ||
    availQuery.isLoading ||
    blockedQuery.isLoading ||
    settingsQuery.isLoading;

  const isError =
    schoolQuery.isError || extraQuery.isError || availQuery.isError || blockedQuery.isError;

  // Build unified event list
  const unifiedEvents = useMemo<UnifiedEvent[]>(() => {
    const list: UnifiedEvent[] = [];

    const mapSlot = (slot: TimeSlot, kind: ScheduleKind): UnifiedEvent => {
      const conf = kindConfig[kind];
      const hasDistinctLabel =
        slot.label &&
        slot.subject_name &&
        slot.label.trim().toLowerCase() !== slot.subject_name.trim().toLowerCase();

      return {
        id: `${kind}-${slot.id}`,
        kind,
        kindLabel: conf.label,
        weekday: slot.weekday,
        start_time: slot.start_time,
        end_time: slot.end_time,
        title: slot.subject_name || slot.label || conf.label,
        subtitle: hasDistinctLabel ? slot.label : undefined,
        color: conf.color,
        bgColor: conf.bgColor,
        borderColor: conf.borderColor,
      };
    };

    (schoolQuery.data || []).forEach((s) => list.push(mapSlot(s, "school-schedule")));
    (extraQuery.data || []).forEach((s) => list.push(mapSlot(s, "extra-classes")));
    (availQuery.data || []).forEach((s) => list.push(mapSlot(s, "availability")));
    (blockedQuery.data || []).forEach((s) => list.push(mapSlot(s, "blocked-times")));

    // Add sleep blocks if settings available
    if (settingsQuery.data?.sleep_start && settingsQuery.data?.sleep_end) {
      const conf = kindConfig.sleep;
      for (let w = 0; w < 7; w++) {
        list.push({
          id: `sleep-${w}`,
          kind: "sleep",
          kindLabel: conf.label,
          weekday: w,
          start_time: settingsQuery.data.sleep_start,
          end_time: settingsQuery.data.sleep_end,
          title: "Giờ ngủ của con",
          subtitle: "Khoảng nghỉ ngơi hồi phục",
          color: conf.color,
          bgColor: conf.bgColor,
          borderColor: conf.borderColor,
        });
      }
    }

    // Sort chronologically: weekday first, then start_time
    return list.sort((a, b) => {
      if (a.weekday !== b.weekday) return a.weekday - b.weekday;
      return a.start_time.localeCompare(b.start_time);
    });
  }, [
    schoolQuery.data,
    extraQuery.data,
    availQuery.data,
    blockedQuery.data,
    settingsQuery.data,
  ]);

  // Group events by day
  const eventsByDay = useMemo(() => {
    const map = new Map<number, UnifiedEvent[]>();
    for (let i = 0; i < 7; i++) map.set(i, []);
    for (const ev of unifiedEvents) {
      map.get(ev.weekday)?.push(ev);
    }
    return map;
  }, [unifiedEvents]);

  // Statistics
  const stats = useMemo(() => {
    const schoolCount = schoolQuery.data?.length || 0;
    const extraCount = extraQuery.data?.length || 0;
    const blockedCount = blockedQuery.data?.length || 0;

    let totalAvailMinutes = 0;
    for (const s of availQuery.data || []) {
      const [sh, sm] = s.start_time.split(":").map(Number);
      const [eh, em] = s.end_time.split(":").map(Number);
      const mins = eh * 60 + em - (sh * 60 + sm);
      if (mins > 0) totalAvailMinutes += mins;
    }

    const availHours = (totalAvailMinutes / 60).toFixed(1);

    return {
      schoolCount,
      extraCount,
      blockedCount,
      availHours,
      sleepRange: settingsQuery.data?.sleep_start
        ? `${settingsQuery.data.sleep_start} – ${settingsQuery.data.sleep_end}`
        : "22:00 – 06:30",
    };
  }, [schoolQuery.data, extraQuery.data, availQuery.data, blockedQuery.data, settingsQuery.data]);

  const daysToRender = useMemo(() => {
    if (selectedDay === "all") return [0, 1, 2, 3, 4, 5, 6];
    return [selectedDay as number];
  }, [selectedDay]);

  // Time periods for Matrix Table
  const timePeriods = [
    { key: "morning", label: "Buổi sáng", time: "07:00 – 11:30" },
    { key: "noon", label: "Buổi trưa", time: "11:30 – 13:30" },
    { key: "afternoon", label: "Buổi chiều", time: "13:30 – 17:30" },
    { key: "evening", label: "Buổi tối", time: "17:30 – 21:30" },
    { key: "night", label: "Đêm khuya", time: "22:00+" },
  ];

  const getEventsForPeriod = (dayIdx: number, periodKey: string) => {
    const dayEvs = eventsByDay.get(dayIdx) || [];
    return dayEvs.filter((ev) => {
      const start = ev.start_time;
      if (periodKey === "morning") return start >= "06:00" && start < "11:30";
      if (periodKey === "noon") return start >= "11:30" && start < "13:30";
      if (periodKey === "afternoon") return start >= "13:30" && start < "17:30";
      if (periodKey === "evening") return start >= "17:30" && start < "21:45";
      if (periodKey === "night") return start >= "21:45" || ev.kind === "sleep";
      return false;
    });
  };

  return (
    <Card
      className="schedule-panel-card"
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span>Toàn bộ lịch tuần của con</span>
          <Tag color="cyan" style={{ borderRadius: 12, fontWeight: 500 }}>
            {unifiedEvents.length - 7} sự kiện học & sinh hoạt
          </Tag>
        </div>
      }
      extra={
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <Segmented
            size="small"
            value={viewMode}
            onChange={(val) => setViewMode(val as "timeline" | "matrix")}
            options={[
              { value: "timeline", label: "Dòng thời gian", icon: <UnorderedListOutlined /> },
              { value: "matrix", label: "Bảng ma trận tuần", icon: <TableOutlined /> },
            ]}
          />
        </div>
      }
    >
      <p className="panel-intro" style={{ marginBottom: 16 }}>
        Bức tranh 360 độ toàn diện về một tuần của con: kết hợp giờ học ở trường, các buổi học
        thêm, khung giờ rảnh tự học và thời gian sinh hoạt, nghỉ ngơi.
      </p>

      {/* Top 5 Highlight Statistics */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          marginBottom: 18,
        }}
      >
        <div
          onClick={() => onNavigateTab?.("school-schedule")}
          style={{
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            borderRadius: 8,
            padding: "10px 14px",
            cursor: onNavigateTab ? "pointer" : "default",
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 600, color: "#1d4ed8", display: "flex", alignItems: "center", gap: 6 }}>
            <ReadOutlined /> Ở TRƯỜNG
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#1e3a8a", marginTop: 4 }}>
            {stats.schoolCount} <span style={{ fontSize: 12, fontWeight: 400 }}>tiết/tuần</span>
          </div>
        </div>

        <div
          onClick={() => onNavigateTab?.("extra-classes")}
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: 8,
            padding: "10px 14px",
            cursor: onNavigateTab ? "pointer" : "default",
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 600, color: "#b45309", display: "flex", alignItems: "center", gap: 6 }}>
            <CalendarOutlined /> HỌC THÊM
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#78350f", marginTop: 4 }}>
            {stats.extraCount} <span style={{ fontSize: 12, fontWeight: 400 }}>buổi/tuần</span>
          </div>
        </div>

        <div
          onClick={() => onNavigateTab?.("availability")}
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: 8,
            padding: "10px 14px",
            cursor: onNavigateTab ? "pointer" : "default",
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 600, color: "#15803d", display: "flex", alignItems: "center", gap: 6 }}>
            <ClockCircleOutlined /> GIỜ TỰ HỌC
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#14532d", marginTop: 4 }}>
            {stats.availHours} <span style={{ fontSize: 12, fontWeight: 400 }}>giờ khả dụng</span>
          </div>
        </div>

        <div
          onClick={() => onNavigateTab?.("blocked-times")}
          style={{
            background: "#faf5ff",
            border: "1px solid #e9d5ff",
            borderRadius: 8,
            padding: "10px 14px",
            cursor: onNavigateTab ? "pointer" : "default",
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 600, color: "#6b21a8", display: "flex", alignItems: "center", gap: 6 }}>
            <CoffeeOutlined /> ĂN & SINH HOẠT
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#581c87", marginTop: 4 }}>
            {stats.blockedCount} <span style={{ fontSize: 12, fontWeight: 400 }}>khung giờ</span>
          </div>
        </div>

        <div
          style={{
            background: "#eef2ff",
            border: "1px solid #c7d2fe",
            borderRadius: 8,
            padding: "10px 14px",
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 600, color: "#3730a3", display: "flex", alignItems: "center", gap: 6 }}>
            <MoonOutlined /> GIẤC NGỦ
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#312e81", marginTop: 4 }}>
            {stats.sleepRange}
          </div>
        </div>
      </div>

      {/* Color Legend */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          padding: "8px 12px",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: 6,
          marginBottom: 16,
          fontSize: 12,
        }}
      >
        <span style={{ fontWeight: 600, color: "#64748b" }}>Chú thích màu:</span>
        <Space size={10} wrap>
          <Tag color="blue">🟦 Ở trường</Tag>
          <Tag color="orange">🟧 Học thêm</Tag>
          <Tag color="green">🟩 Giờ có thể tự học</Tag>
          <Tag color="purple">🟪 Ăn & Sinh hoạt</Tag>
          <Tag color="geekblue">🌙 Giấc ngủ</Tag>
        </Space>
      </div>

      {isLoading ? (
        <LoadingState compact />
      ) : isError ? (
        <Alert type="error" showIcon title="Không tải được dữ liệu lịch" />
      ) : unifiedEvents.length <= 7 ? (
        <Empty
          description="Chưa có khung giờ nào được thiết lập. Bạn hãy nhập lịch ở trường hoặc giờ rảnh ở các tab bên cạnh để hệ thống tổng hợp bức tranh toàn tuần."
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      ) : (
        <div>
          {/* View Mode 1: Timeline / Daily Flow */}
          {viewMode === "timeline" && (
            <div>
              {/* Day filter */}
              <div style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>Lọc ngày:</span>
                <Segmented
                  size="small"
                  value={selectedDay}
                  onChange={(val) => setSelectedDay(val as any)}
                  options={[
                    { value: "all", label: "Tất cả các ngày" },
                    ...[0, 1, 2, 3, 4, 5, 6].map((idx) => ({
                      value: idx,
                      label: `${weekdayShort[idx]} (${eventsByDay.get(idx)?.length || 0})`,
                    })),
                  ]}
                />
              </div>

              {daysToRender.map((dayIdx) => {
                const dayEvs = eventsByDay.get(dayIdx) || [];
                if (dayEvs.length === 0 && selectedDay === "all") return null;

                return (
                  <div
                    key={dayIdx}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: 10,
                      marginBottom: 16,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        padding: "10px 16px",
                        background: "#f8fafc",
                        borderBottom: "1px solid #e2e8f0",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="schedule-day-badge">{weekdayShort[dayIdx]}</span>
                        <strong style={{ fontSize: 14, color: "#1e293b" }}>
                          {weekdays[dayIdx]}
                        </strong>
                        <span style={{ fontSize: 12, color: "#64748b" }}>
                          ({dayEvs.length} sự kiện)
                        </span>
                      </div>
                    </div>

                    <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
                      {dayEvs.length === 0 ? (
                        <div style={{ color: "#94a3b8", textAlign: "center", padding: "12px 0", fontSize: 13 }}>
                          Ngày này chưa có lịch nào.
                        </div>
                      ) : (
                        dayEvs.map((ev) => (
                          <div
                            key={ev.id}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "8px 12px",
                              background: ev.bgColor,
                              border: `1px solid ${ev.borderColor}`,
                              borderRadius: 6,
                              flexWrap: "wrap",
                              gap: 8,
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                              <span
                                style={{
                                  fontSize: 12,
                                  fontWeight: 700,
                                  color: ev.color,
                                  minWidth: 90,
                                }}
                              >
                                {ev.start_time} – {ev.end_time}
                              </span>

                              <Tag
                                color={kindConfig[ev.kind].tagColor}
                                style={{ margin: 0, fontWeight: 500 }}
                              >
                                {ev.kindLabel}
                              </Tag>

                              <strong style={{ fontSize: 13, color: "#1e293b" }}>{ev.title}</strong>

                              {ev.subtitle && (
                                <span style={{ fontSize: 12, color: "#64748b" }}>
                                  ({ev.subtitle})
                                </span>
                              )}
                            </div>

                            {ev.kind !== "sleep" && onNavigateTab && (
                              <Button
                                size="small"
                                type="text"
                                style={{ color: ev.color, fontSize: 11 }}
                                onClick={() => onNavigateTab(ev.kind as ScheduleKind)}
                              >
                                Quản lý
                              </Button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* View Mode 2: Master Weekly Matrix Table */}
          {viewMode === "matrix" && (
            <div className="schedule-matrix-wrapper">
              <table className="schedule-matrix-table">
                <thead>
                  <tr>
                    <th style={{ width: 140 }}>Khung thời gian</th>
                    {[0, 1, 2, 3, 4, 5, 6].map((w) => (
                      <th key={w}>
                        <div>{weekdays[w]}</div>
                        <div style={{ fontSize: 11, fontWeight: 400, color: "#64748b" }}>
                          ({eventsByDay.get(w)?.length || 0} sự kiện)
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timePeriods.map((period) => (
                    <tr key={period.key}>
                      <td style={{ background: "#f8fafc", fontWeight: 500 }}>
                        <div style={{ fontWeight: 600 }}>{period.label}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>{period.time}</div>
                      </td>
                      {[0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
                        const evs = getEventsForPeriod(dayIdx, period.key);
                        return (
                          <td key={dayIdx} style={{ verticalAlign: "top" }}>
                            {evs.length === 0 ? (
                              <div style={{ color: "#cbd5e1", textAlign: "center", fontSize: 11, padding: "8px 0" }}>
                                —
                              </div>
                            ) : (
                              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                {evs.map((ev) => (
                                  <Tooltip
                                    key={ev.id}
                                    title={`${ev.kindLabel}: ${ev.title} (${ev.start_time}–${ev.end_time})`}
                                  >
                                    <div
                                      onClick={() => ev.kind !== "sleep" && onNavigateTab?.(ev.kind as ScheduleKind)}
                                      style={{
                                        padding: "3px 6px",
                                        background: ev.bgColor,
                                        border: `1px solid ${ev.borderColor}`,
                                        borderRadius: 4,
                                        fontSize: 11,
                                        cursor: onNavigateTab ? "pointer" : "default",
                                      }}
                                    >
                                      <div style={{ fontWeight: 600, color: ev.color, lineHeight: 1.2 }}>
                                        {ev.title}
                                      </div>
                                      <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
                                        {ev.start_time}–{ev.end_time}
                                      </div>
                                    </div>
                                  </Tooltip>
                                ))}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

