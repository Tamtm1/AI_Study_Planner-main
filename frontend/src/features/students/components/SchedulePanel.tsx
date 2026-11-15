import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  Popconfirm,
  Segmented,
  Select,
  Tag,
  Tooltip,
} from "antd";
import { Modal } from "@/components/ui/Modal";
import {
  CalendarOutlined,
  CameraOutlined,
  ClockCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  FileImageOutlined,
  PlusOutlined,
  TableOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { TimetableImportModal } from "./TimetableImportModal";
import {
  plannerInputsApi,
  type ScheduleKind,
  type SlotInput,
  type TimeSlot,
} from "../api/plannerInputsApi";
import { EmptyState } from "@/components/common/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { SubjectMark } from "@/components/ui/SubjectBadge";
import { scheduleLabels } from "../utils/schedules";
import { saveWeekdaySlots } from "../utils/saveWeekdaySlots";

type ScheduleFormInput = SlotInput & { weekdays?: number[] };

const weekdays = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"];
const weekdayShort = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

const descriptions: Record<ScheduleKind, string> = {
  "school-schedule": "Giờ học cố định ở trường được giữ trống khỏi kế hoạch tự học.",
  "extra-classes":
    "Lịch học thêm được tránh khi xếp phiên. Gắn môn liên quan để hệ thống tính thời lượng học thêm khi phân bổ ưu tiên.",
  availability:
    "Các khoảng con có thể tự học. Hệ thống sẽ trừ giờ học, giờ nghỉ, giấc ngủ và các phiên đã xếp.",
  "blocked-times": "Dành riêng thời gian cho ăn, nghỉ, sinh hoạt hoặc hoạt động cố định khác.",
};

const standardPeriods = [
  { session: "morning", period: 1, label: "Sáng · Tiết 1", start: "07:15", end: "08:00" },
  { session: "morning", period: 2, label: "Sáng · Tiết 2", start: "08:05", end: "08:50" },
  { session: "morning", period: 3, label: "Sáng · Tiết 3", start: "09:05", end: "09:50" },
  { session: "morning", period: 4, label: "Sáng · Tiết 4", start: "09:55", end: "10:40" },
  { session: "afternoon", period: 1, label: "Chiều · Tiết 1", start: "14:00", end: "14:45" },
  { session: "afternoon", period: 2, label: "Chiều · Tiết 2", start: "14:50", end: "15:35" },
  { session: "afternoon", period: 3, label: "Chiều · Tiết 3", start: "15:45", end: "16:30" },
];

export function SchedulePanel({ studentId, kind }: { studentId: string; kind: ScheduleKind }) {
  const { message } = App.useApp();
  const client = useQueryClient();
  const [form] = Form.useForm<ScheduleFormInput>();
  const [editing, setEditing] = useState<TimeSlot | null>(null);
  const [open, setOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grouped" | "matrix">("grouped");
  const [selectedDay, setSelectedDay] = useState<string | number>("all");
  const multipleDays =
    !editing &&
    (kind === "extra-classes" || kind === "availability" || kind === "blocked-times");

  const timetableImage = useQuery({
    queryKey: ["timetable-image", studentId],
    queryFn: () => plannerInputsApi.timetableImage(studentId),
    enabled: kind === "school-schedule",
  });

  const key = ["schedule", studentId, kind];
  const requiresSubject = kind === "school-schedule" || kind === "extra-classes";
  const slots = useQuery({
    queryKey: key,
    queryFn: () => plannerInputsApi.slots(studentId, kind),
  });

  const subjects = useQuery({
    queryKey: ["student-subjects", studentId],
    queryFn: () => plannerInputsApi.selections(studentId),
    enabled: requiresSubject,
  });

  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: key }),
      client.invalidateQueries({ queryKey: ["slot-preview", studentId] }),
      client.invalidateQueries({ queryKey: ["timetable-image", studentId] }),
    ]);

  const save = useMutation({
    mutationFn: async ({ weekdays: selectedWeekdays, ...value }: ScheduleFormInput) => {
      if (multipleDays) {
        return saveWeekdaySlots(selectedWeekdays ?? [], (weekday) =>
          plannerInputsApi.addSlot(studentId, kind, { ...value, weekday }),
        );
      }
      if (editing) await plannerInputsApi.updateSlot(studentId, kind, editing.id, value);
      else await plannerInputsApi.addSlot(studentId, kind, value);
      return { savedDays: [value.weekday], failedDays: [] };
    },
    onSuccess: async ({ savedDays, failedDays }) => {
      if (failedDays.length) {
        form.setFieldValue("weekdays", failedDays);
        await refresh();
        return;
      }
      await refresh();
      setOpen(false);
      message.success(multipleDays ? `Đã thêm ${savedDays.length} lịch học thêm` : "Đã lưu khung giờ");
    },
    onError: () =>
      message.error("Không lưu được khung giờ. Kiểm tra thời gian, môn học và các khung trùng nhau."),
  });

  const remove = useMutation({
    mutationFn: (id: string) => plannerInputsApi.deleteSlot(studentId, kind, id),
    onSuccess: async () => {
      await refresh();
      message.success("Đã xóa khung giờ");
    },
    onError: () => message.error("Không xóa được khung giờ"),
  });

  const start = (
    slot?: TimeSlot,
    defaultWeekday?: number,
    defaultStart?: string,
    defaultEnd?: string
  ) => {
    save.reset();
    setEditing(slot ?? null);
    form.resetFields();
    form.setFieldsValue(
      slot
        ? {
            weekday: slot.weekday,
            start_time: slot.start_time,
            end_time: slot.end_time,
            subject_name: slot.subject_name,
            subject_id: slot.subject_id,
            label: slot.label,
          }
        : {
            weekday:
              defaultWeekday ??
              (typeof selectedDay === "number" ? (selectedDay as number) : 0),
            weekdays: [defaultWeekday ?? (typeof selectedDay === "number" ? selectedDay : 0)],
            start_time: defaultStart || "",
            end_time: defaultEnd || "",
            subject_name: "",
            subject_id: null,
            label: "",
          }
    );
    setOpen(true);
  };

  // Sort slots by weekday then start_time
  const sortedSlots = useMemo(() => {
    if (!slots.data) return [];
    return [...slots.data].sort((a, b) => {
      if (a.weekday !== b.weekday) return a.weekday - b.weekday;
      return a.start_time.localeCompare(b.start_time);
    });
  }, [slots.data]);

  // Group slots by weekday 0..6
  const slotsByDay = useMemo(() => {
    const map = new Map<number, TimeSlot[]>();
    for (let i = 0; i < 7; i++) map.set(i, []);
    for (const slot of sortedSlots) {
      const list = map.get(slot.weekday) || [];
      list.push(slot);
      map.set(slot.weekday, list);
    }
    return map;
  }, [sortedSlots]);

  // Dynamic matrix periods
  const matrixPeriods = useMemo(() => {
    const customTimes = new Set<string>();
    for (const slot of sortedSlots) {
      const keyStr = `${slot.start_time}-${slot.end_time}`;
      const isStandard = standardPeriods.some((p) => `${p.start}-${p.end}` === keyStr);
      if (!isStandard) customTimes.add(keyStr);
    }
    const extraRows = Array.from(customTimes).map((timeKey) => {
      const [start, end] = timeKey.split("-");
      return {
        session: start < "12:00" ? "morning" : "afternoon",
        period: 99,
        label: `${start < "12:00" ? "Sáng" : "Chiều"} · Tự do`,
        start,
        end,
      };
    });
    return [...standardPeriods, ...extraRows].sort((a, b) => a.start.localeCompare(b.start));
  }, [sortedSlots]);

  const daysToRender = useMemo(() => {
    if (selectedDay === "all") {
      // If "all", show days that have slots; if none have slots, return all weekdays 0..6
      const daysWithSlots = [0, 1, 2, 3, 4, 5, 6].filter(
        (dayIdx) => (slotsByDay.get(dayIdx)?.length || 0) > 0
      );
      return daysWithSlots.length > 0 ? daysWithSlots : [0, 1, 2, 3, 4, 5, 6];
    }
    return [selectedDay as number];
  }, [selectedDay, slotsByDay]);

  return (
    <Card
      className="schedule-panel-card"
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span>{scheduleLabels[kind]}</span>
          {sortedSlots.length > 0 && (
            <Tag color="blue" style={{ borderRadius: 12, fontWeight: 500 }}>
              {sortedSlots.length} {kind === "school-schedule" ? "tiết học" : "khung giờ"}
            </Tag>
          )}
        </div>
      }
      extra={
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {kind === "school-schedule" && sortedSlots.length > 0 && (
            <Segmented
              size="small"
              value={viewMode}
              onChange={(val) => setViewMode(val as "grouped" | "matrix")}
              options={[
                { value: "grouped", label: "Theo ngày", icon: <UnorderedListOutlined /> },
                { value: "matrix", label: "Bảng tuần", icon: <TableOutlined /> },
              ]}
            />
          )}
          {kind === "school-schedule" && (
            <Button
              type="primary"
              style={{ background: "#2563eb" }}
              size="small"
              icon={<CameraOutlined />}
              onClick={() => setImportOpen(true)}
            >
              Nhập từ ảnh (AI Scan)
            </Button>
          )}
          <Button size="small" icon={<PlusOutlined />} onClick={() => start()}>
            Thêm thủ công
          </Button>
        </div>
      }
    >
      {/* Banner when timetable was scanned from image */}
      {kind === "school-schedule" && timetableImage.data?.image_url && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            padding: "10px 14px",
            marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <img
              src={timetableImage.data.image_url}
              alt="TKB gần nhất"
              style={{
                width: 48,
                height: 36,
                objectFit: "cover",
                borderRadius: 4,
                border: "1px solid #cbd5e1",
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#1e293b",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {timetableImage.data.title || "Thời khóa biểu đã nhập từ ảnh"}
              </div>
              <div style={{ fontSize: 11, color: "#64748b" }}>
                Cập nhật lúc: {timetableImage.data.updated_at}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button
              size="small"
              icon={<FileImageOutlined />}
              onClick={() => window.open(timetableImage.data!.image_url, "_blank")}
            >
              Xem ảnh gốc
            </Button>
            <Button
              size="small"
              type="primary"
              ghost
              icon={<CameraOutlined />}
              onClick={() => setImportOpen(true)}
            >
              Tải ảnh khác để đổi TKB
            </Button>
          </div>
        </div>
      )}

      <p className="panel-intro">{descriptions[kind]}</p>

      {slots.isLoading ? (
        <LoadingState compact />
      ) : slots.isError ? (
        <Alert
          type="error"
          showIcon
          title="Không tải được lịch"
          action={<Button onClick={() => void slots.refetch()}>Thử lại</Button>}
        />
      ) : sortedSlots.length === 0 ? (
        <EmptyState
          icon={<CalendarOutlined />}
          title="Chưa có khung giờ"
          description="Thêm các khung lặp lại hằng tuần hoặc tải ảnh thời khóa biểu để kế hoạch phản ánh đúng lịch sinh hoạt của con."
          action={
            kind === "school-schedule" ? (
              <Button
                type="primary"
                icon={<CameraOutlined />}
                style={{ background: "#2563eb" }}
                onClick={() => setImportOpen(true)}
              >
                Nhập từ ảnh thời khóa biểu
              </Button>
            ) : (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => start()}>
                Thêm khung giờ đầu tiên
              </Button>
            )
          }
        />
      ) : (
        <div>
          {/* Day selection toolbar */}
          <div className="schedule-toolbar">
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>Xem ngày:</span>
              <Segmented
                size="small"
                value={selectedDay}
                onChange={(val) => setSelectedDay(val as any)}
                options={[
                  { value: "all", label: `Tất cả (${sortedSlots.length})` },
                  ...[0, 1, 2, 3, 4, 5, 6].map((idx) => {
                    const count = slotsByDay.get(idx)?.length || 0;
                    return {
                      value: idx,
                      label: `${weekdayShort[idx]} (${count})`,
                    };
                  }),
                ]}
              />
            </div>
          </div>

          {/* View Mode 1: Day Groups */}
          {viewMode === "grouped" && (
            <div>
              {daysToRender.map((dayIdx) => {
                const daySlots = slotsByDay.get(dayIdx) || [];
                return (
                  <div key={dayIdx} className="schedule-day-group">
                    <div className="schedule-day-group-header">
                      <div className="schedule-day-title">
                        <span className="schedule-day-badge">{weekdayShort[dayIdx]}</span>
                        <strong style={{ fontSize: 14, color: "#1e293b" }}>
                          {weekdays[dayIdx]}
                        </strong>
                        <Tag
                          color={daySlots.length ? "blue" : "default"}
                          style={{ margin: 0, borderRadius: 10 }}
                        >
                          {daySlots.length}{" "}
                          {kind === "school-schedule" ? "tiết học" : "khung giờ"}
                        </Tag>
                      </div>
                    </div>

                    <div className="schedule-slots-container">
                      {daySlots.length === 0 ? (
                        <div
                          style={{
                            padding: "16px",
                            textAlign: "center",
                            color: "#94a3b8",
                            fontSize: 13,
                          }}
                        >
                          Chưa có khung giờ nào trong {weekdays[dayIdx]}.{" "}
                          <Button
                            size="small"
                            type="link"
                            style={{ padding: 0 }}
                            onClick={() => start(undefined, dayIdx)}
                          >
                            + Thêm ngay
                          </Button>
                        </div>
                      ) : (
                        daySlots.map((slot) => {
                          const hasDistinctLabel =
                            slot.label &&
                            slot.subject_name &&
                            slot.label.trim().toLowerCase() !==
                              slot.subject_name.trim().toLowerCase();

                          return (
                            <div key={slot.id} className="schedule-slot-card">
                              <div className="schedule-slot-info">
                                <Tag
                                  icon={<ClockCircleOutlined />}
                                  color="default"
                                  style={{
                                    fontSize: 12,
                                    padding: "2px 8px",
                                    fontWeight: 500,
                                    margin: 0,
                                  }}
                                >
                                  {slot.start_time} – {slot.end_time}
                                </Tag>

                                <span
                                  style={{
                                    fontSize: 13,
                                    fontWeight: 600,
                                    color: "#1e293b",
                                  }}
                                >
                                  {slot.subject_name || slot.label}
                                </span>

                                {hasDistinctLabel && (
                                  <span style={{ fontSize: 12, color: "#64748b" }}>
                                    ({slot.label})
                                  </span>
                                )}

                                {slot.subject_id && (
                                  <Tag color="cyan" style={{ margin: 0 }}>
                                    Đã gắn môn
                                  </Tag>
                                )}
                              </div>

                              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                <Button
                                  size="small"
                                  icon={<EditOutlined />}
                                  onClick={() => start(slot)}
                                >
                                  Sửa
                                </Button>
                                <Popconfirm
                                  title="Xóa khung giờ này?"
                                  okText="Xóa"
                                  cancelText="Giữ lại"
                                  onConfirm={() => remove.mutate(slot.id)}
                                >
                                  <Button
                                    type="text"
                                    size="small"
                                    danger
                                    icon={<DeleteOutlined />}
                                    disabled={remove.isPending}
                                  >
                                    Xóa
                                  </Button>
                                </Popconfirm>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* View Mode 2: Weekly Matrix Table */}
          {viewMode === "matrix" && (
            <div className="schedule-matrix-wrapper">
              <table className="schedule-matrix-table">
                <thead>
                  <tr>
                    <th style={{ width: 140 }}>Tiết / Giờ học</th>
                    {[0, 1, 2, 3, 4, 5].map((w) => (
                      <th key={w}>
                        <div>{weekdays[w]}</div>
                        <div style={{ fontSize: 11, fontWeight: 400, color: "#64748b" }}>
                          ({slotsByDay.get(w)?.length || 0} tiết)
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrixPeriods.map((period) => (
                    <tr key={`${period.start}-${period.end}`}>
                      <td style={{ background: "#f8fafc", fontWeight: 500 }}>
                        <div style={{ fontWeight: 600 }}>{period.label}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          <ClockCircleOutlined style={{ marginRight: 4 }} />
                          {period.start} – {period.end}
                        </div>
                      </td>
                      {[0, 1, 2, 3, 4, 5].map((dayIdx) => {
                        const daySlots = slotsByDay.get(dayIdx) || [];
                        const slot = daySlots.find(
                          (s) =>
                            s.start_time === period.start ||
                            (s.start_time >= period.start && s.start_time < period.end)
                        );

                        return (
                          <td key={dayIdx}>
                            {slot ? (
                              <div className="schedule-matrix-cell has-slot">
                                <span
                                  style={{
                                    fontWeight: 600,
                                    color: "#1e40af",
                                    fontSize: 12,
                                    textAlign: "center",
                                  }}
                                >
                                  {slot.subject_name || slot.label}
                                </span>
                                <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                                  <Tooltip title="Chỉnh sửa tiết này">
                                    <Button
                                      size="small"
                                      type="text"
                                      icon={<EditOutlined style={{ fontSize: 11 }} />}
                                      onClick={() => start(slot)}
                                      style={{ height: 22, width: 22, padding: 0 }}
                                    />
                                  </Tooltip>
                                  <Popconfirm
                                    title="Xóa tiết học này?"
                                    okText="Xóa"
                                    cancelText="Hủy"
                                    onConfirm={() => remove.mutate(slot.id)}
                                  >
                                    <Button
                                      size="small"
                                      type="text"
                                      danger
                                      icon={<DeleteOutlined style={{ fontSize: 11 }} />}
                                      style={{ height: 22, width: 22, padding: 0 }}
                                    />
                                  </Popconfirm>
                                </div>
                              </div>
                            ) : (
                              <div
                                className="schedule-matrix-cell"
                                onClick={() =>
                                  start(undefined, dayIdx, period.start, period.end)
                                }
                                title={`Bấm để thêm tiết vào ${weekdays[dayIdx]}`}
                              >
                                <PlusOutlined style={{ color: "#94a3b8", fontSize: 12 }} />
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

      {/* Modal Add / Edit TimeSlot */}
      <Modal
        title={`${editing ? "Sửa" : "Thêm"} ${scheduleLabels[kind].toLowerCase()}`}
        open={open}
        onCancel={() => {
          if (!save.isPending) setOpen(false);
        }}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
        cancelButtonProps={{ disabled: save.isPending }}
        closable={{ disabled: save.isPending }}
        forceRender
      >
        <Form
          name={`schedule-${kind}-${studentId}`}
          form={form}
          layout="vertical"
          disabled={save.isPending}
          onFinish={(value) => { if (!save.isPending) save.mutate(value); }}
        >
          {multipleDays && !!save.data?.failedDays.length && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 16 }}
              title={save.data.savedDays.length
                ? `Đã thêm ${save.data.savedDays.length} lịch. Chưa lưu được: ${save.data.failedDays.map((day) => weekdays[day]).join(", ")}.`
                : `Chưa lưu được lịch: ${save.data.failedDays.map((day) => weekdays[day]).join(", ")}.`}
              description="Kiểm tra thông tin và kết nối. Các thứ chưa lưu được giữ lại để thử lại; các lịch đã lưu không bị tạo lại."
            />
          )}
          {multipleDays ? (
            <Form.Item
              name="weekdays"
              label="Thứ trong tuần"
              rules={[{ type: "array", required: true, min: 1, message: "Chọn ít nhất một thứ trong tuần" }]}
              extra="Có thể chọn nhiều thứ. Các buổi dùng chung giờ học, môn và ghi chú bên dưới."
            >
              <Checkbox.Group
                aria-label="Thứ trong tuần"
                style={{ display: "flex", flexWrap: "wrap", gap: "12px 16px" }}
                options={weekdays.map((label, value) => ({ value, label }))}
              />
            </Form.Item>
          ) : <Form.Item
            name="weekday"
            label="Thứ trong tuần"
            rules={[{ required: true, message: "Chọn ngày trong tuần" }]}
          >
            <Select options={weekdays.map((label, value) => ({ value, label }))} />
          </Form.Item>}

          <div className="equal-columns">
            <Form.Item
              name="start_time"
              label="Giờ bắt đầu"
              rules={[{ required: true, message: "Nhập giờ bắt đầu" }]}
            >
              <Input type="time" />
            </Form.Item>
            <Form.Item
              name="end_time"
              label="Giờ kết thúc"
              dependencies={["start_time"]}
              rules={[
                { required: true, message: "Nhập giờ kết thúc" },
                {
                  validator: (_, value) =>
                    !value ||
                    !form.getFieldValue("start_time") ||
                    value > form.getFieldValue("start_time")
                      ? Promise.resolve()
                      : Promise.reject(new Error("Giờ kết thúc phải sau giờ bắt đầu")),
                },
              ]}
            >
              <Input type="time" />
            </Form.Item>
          </div>

          {requiresSubject && (
            <>
              <Form.Item
                name="subject_id"
                label="Môn liên quan trong kế hoạch"
                extra="Có thể để trống nếu đây là môn chưa chọn trong kế hoạch tự học."
              >
                <Select
                  virtual={false}
                  allowClear
                  loading={subjects.isLoading}
                  placeholder="Gắn với môn đã chọn (không bắt buộc)"
                  onChange={(value) => {
                    const subject = subjects.data?.find((item) => item.subject_id === value);
                    if (subject) form.setFieldValue("subject_name", subject.name);
                  }}
                  options={(subjects.data ?? []).map((subject) => ({
                    value: subject.subject_id,
                    label: (
                      <span>
                        <SubjectMark name={subject.name} small /> {subject.name}
                      </span>
                    ),
                  }))}
                />
              </Form.Item>
              <Form.Item
                name="subject_name"
                label="Tên môn / lớp"
                rules={[{ required: true, whitespace: true, message: "Nhập tên môn hoặc lớp học" }]}
              >
                <Input maxLength={255} placeholder="Ví dụ: Toán, Tiếng Việt, Tin học..." />
              </Form.Item>
            </>
          )}

          {kind === "blocked-times" && (
            <Form.Item
              name="label"
              label="Hoạt động"
              rules={[{ required: true, whitespace: true, message: "Nhập tên hoạt động" }]}
            >
              <Input maxLength={255} placeholder="Ví dụ: Ăn tối, sinh hoạt gia đình, thể thao" />
            </Form.Item>
          )}

          {kind === "extra-classes" && (
            <Form.Item
              name="label"
              label="Ghi chú thêm (không bắt buộc)"
            >
              <Input maxLength={255} placeholder="Ví dụ: Học thầy Nam, trung tâm ABC..." />
            </Form.Item>
          )}
        </Form>
      </Modal>

      <TimetableImportModal
        studentId={studentId}
        open={importOpen}
        onClose={() => setImportOpen(false)}
      />
    </Card>
  );
}
