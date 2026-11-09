import { useState } from "react";
import { isAxiosError } from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Checkbox, Image, Input, Spin, Table, Tag, Typography, Upload } from "antd";
import {
  CameraOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileImageOutlined,
  InboxOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { Modal } from "@/components/ui/Modal";
import {
  plannerInputsApi,
  type ScannedSlot,
  type TimetableScanResult,
} from "../api/plannerInputsApi";

const { Text } = Typography;
const { Dragger } = Upload;

const weekdays = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"];

interface TimetableImportModalProps {
  studentId: string;
  studentName?: string;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function TimetableImportModal({
  studentId,
  studentName,
  open,
  onClose,
  onSuccess,
}: TimetableImportModalProps) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();

  const [scanResult, setScanResult] = useState<TimetableScanResult | null>(null);
  const [editableSlots, setEditableSlots] = useState<ScannedSlot[]>([]);
  const [replaceExisting, setReplaceExisting] = useState(true);

  // 1. Mutation: Scan Image via Backend -> Cloudinary + Gemini Vision
  const scanMutation = useMutation({
    mutationFn: async (file: File) => {
      return await plannerInputsApi.scanTimetable(studentId, file);
    },
    onSuccess: (data) => {
      setScanResult(data);
      setEditableSlots(data.slots || []);
      message.success(`Đã nhận diện thành công ${data.slots.length} tiết học từ ảnh!`);
    },
    onError: (err: any) => {
      const timedOut = isAxiosError(err) && ["ECONNABORTED", "ETIMEDOUT"].includes(err.code ?? "");
      const msg = timedOut
        ? "Hết thời gian chờ kết quả quét ảnh. Lịch chưa được lưu; vui lòng thử lại với ảnh cắt gọn phần bảng thời khóa biểu."
        : err?.response?.data?.detail || "Không thể phân tích ảnh thời khóa biểu. Vui lòng thử lại.";
      message.error(msg);
    },
  });

  // 2. Mutation: Apply approved slots to DB
  const applyMutation = useMutation({
    mutationFn: async () => {
      if (!scanResult) throw new Error("Chưa có dữ liệu quét");
      return await plannerInputsApi.applyTimetable(studentId, {
        mode: replaceExisting ? "replace" : "merge",
        image_url: scanResult.image_url,
        public_id: scanResult.public_id,
        title: scanResult.title,
        class_name: scanResult.class_name || undefined,
        school_year: scanResult.school_year || undefined,
        slots: editableSlots.map((s) => ({
          weekday: s.weekday,
          start_time: s.start_time,
          end_time: s.end_time,
          subject_name: s.subject_name,
        })),
      });
    },
    onSuccess: (res) => {
      // The write is complete. Close directly: the mutation is still pending
      // during onSuccess, so the guarded user-cancel handler cannot be used here.
      setScanResult(null);
      setEditableSlots([]);
      onClose();
      message.success(res.count ? `Đã lưu ${res.count} tiết học vào thời khóa biểu!` : "Đã cập nhật thời khóa biểu!");
      // Refresh in the background; slow reads must not prolong the save spinner.
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: ["schedule", studentId, "school-schedule"] }),
        queryClient.invalidateQueries({ queryKey: ["timetable-image", studentId] }),
        queryClient.invalidateQueries({ queryKey: ["slot-preview", studentId] }),
        queryClient.invalidateQueries({ queryKey: ["student-tasks"] }),
      ]);
      onSuccess?.();
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.detail || "Không thể lưu thời khóa biểu. Vui lòng kiểm tra lại.";
      message.error(msg);
    },
  });

  const handleClose = () => {
    if (scanMutation.isPending || applyMutation.isPending) return;
    setScanResult(null);
    setEditableSlots([]);
    onClose();
  };

  const handleUpload = (file: File) => {
    setScanResult(null);
    setEditableSlots([]);
    scanMutation.mutate(file);
    return false; // prevent default antd upload
  };

  const handleCellChange = (weekday: number, session: string, period: number, newSubject: string) => {
    setEditableSlots((prev) => {
      const index = prev.findIndex(
        (s) => s.weekday === weekday && s.session === session && s.period === period
      );
      if (index >= 0) {
        if (!newSubject.trim()) {
          // Remove slot if cleared
          return prev.filter((_, i) => i !== index);
        }
        const updated = [...prev];
        updated[index] = { ...updated[index], subject_name: newSubject.trim() };
        return updated;
      } else if (newSubject.trim()) {
        // Add new slot if cell was empty
        const defaultTime =
          session === "morning"
            ? period === 1 ? ["07:15", "08:00"] : period === 2 ? ["08:05", "08:50"] : period === 3 ? ["09:05", "09:50"] : period === 4 ? ["09:55", "10:40"] : ["10:45", "11:30"]
            : period === 1 ? ["14:00", "14:45"] : period === 2 ? ["14:50", "15:35"] : period === 3 ? ["15:45", "16:30"] : ["16:35", "17:20"];
        return [
          ...prev,
          {
            weekday,
            session: session as any,
            period,
            start_time: defaultTime[0],
            end_time: defaultTime[1],
            subject_name: newSubject.trim(),
          },
        ];
      }
      return prev;
    });
  };

  // Build grid data for table display
  const periodsConfig = [
    { session: "morning", period: 1, label: "Sáng · Tiết 1", time: "07:15–08:00" },
    { session: "morning", period: 2, label: "Sáng · Tiết 2", time: "08:05–08:50" },
    { session: "morning", period: 3, label: "Sáng · Tiết 3", time: "09:05–09:50" },
    { session: "morning", period: 4, label: "Sáng · Tiết 4", time: "09:55–10:40" },
    { session: "morning", period: 5, label: "Sáng · Tiết 5", time: "10:45–11:30" },
    { session: "afternoon", period: 1, label: "Chiều · Tiết 1", time: "14:00–14:45" },
    { session: "afternoon", period: 2, label: "Chiều · Tiết 2", time: "14:50–15:35" },
    { session: "afternoon", period: 3, label: "Chiều · Tiết 3", time: "15:45–16:30" },
    { session: "afternoon", period: 4, label: "Chiều · Tiết 4", time: "16:35–17:20" },
  ];

  const columns = [
    {
      title: "Tiết / Giờ học",
      dataIndex: "periodLabel",
      key: "periodLabel",
      width: 130,
      render: (_: any, record: any) => (
        <div>
          <strong style={{ fontSize: 13 }}>{record.label}</strong>
          <div style={{ fontSize: 11, color: "#64748b" }}>
            <ClockCircleOutlined style={{ marginRight: 4 }} />
            {record.time}
          </div>
        </div>
      ),
    },
    ...[0, 1, 2, 3, 4, 5, 6].map((w) => ({
      title: weekdays[w],
      dataIndex: `day_${w}`,
      key: `day_${w}`,
      render: (_: any, record: any) => {
        const slot = editableSlots.find(
          (s) => s.weekday === w && s.session === record.session && s.period === record.period
        );
        return (
          <Input
            size="small"
            disabled={applyMutation.isPending}
            placeholder="—"
            value={slot?.subject_name || ""}
            onChange={(e) => handleCellChange(w, record.session, record.period, e.target.value)}
            style={{
              fontWeight: slot?.subject_name ? 600 : 400,
              backgroundColor: slot?.subject_name ? "#eff6ff" : "transparent",
              borderColor: slot?.subject_name ? "#93c5fd" : "#e2e8f0",
              color: slot?.subject_name ? "#1d4ed8" : "inherit",
              fontSize: 12,
              textAlign: "center",
            }}
          />
        );
      },
    })),
  ];

  const dataSource = periodsConfig.map((p) => ({
    key: `period-${p.session}-${p.period}`,
    ...p,
  }));

  return (
    <Modal
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <CameraOutlined style={{ color: "#3b82f6" }} />
          <span>Tải ảnh Thời Khóa Biểu thông minh (AI Scan)</span>
          {studentName && <Tag color="blue">{studentName}</Tag>}
        </div>
      }
      open={open}
      onCancel={handleClose}
      closable={{ disabled: scanMutation.isPending || applyMutation.isPending }}
      width={920}
      footer={
        scanResult ? (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
            <Checkbox
              checked={replaceExisting}
              disabled={applyMutation.isPending}
              onChange={(e) => setReplaceExisting(e.target.checked)}
            >
              <strong>Ghi đè thời khóa biểu cũ</strong> (Xóa TKB trường cũ để thay thế bằng TKB này)
            </Checkbox>
            <div style={{ display: "flex", gap: 8 }}>
              <Button disabled={applyMutation.isPending} onClick={() => setScanResult(null)} icon={<ReloadOutlined />}>
                Chọn ảnh khác
              </Button>
              <Button disabled={applyMutation.isPending} onClick={handleClose}>Hủy</Button>
              <Button
                type="primary"
                icon={<CheckCircleOutlined />}
                loading={applyMutation.isPending}
                disabled={editableSlots.length === 0}
                onClick={() => { if (!applyMutation.isPending) applyMutation.mutate(); }}
              >
                Xác nhận & Áp dụng vào Lịch ({editableSlots.length} tiết)
              </Button>
            </div>
          </div>
        ) : null
      }
    >
      {!scanResult ? (
        <div style={{ padding: "16px 0" }}>
          {scanMutation.isPending ? (
            <div
              style={{
                minHeight: 260,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 16,
              }}
            >
              <Spin size="large" />
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 16, fontWeight: 600 }}>
                  Đang tải ảnh lên Cloudinary & phân tích TKB bằng Gemini AI...
                </div>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  Hệ thống đang đọc các thứ, tiết học và tên môn. Quá trình có thể mất 1–2 phút; vui lòng giữ cửa sổ này mở.
                </Text>
              </div>
            </div>
          ) : (
            <>
              <Dragger
                name="timetable-file"
                multiple={false}
                accept="image/png,image/jpeg,image/jpg,image/webp"
                beforeUpload={handleUpload}
                showUploadList={false}
                style={{ padding: "28px 16px", borderRadius: 12, border: "2px dashed #93c5fd" }}
              >
                <p className="ant-upload-drag-icon">
                  <InboxOutlined style={{ color: "#3b82f6", fontSize: 48 }} />
                </p>
                <p className="ant-upload-text" style={{ fontSize: 16, fontWeight: 600 }}>
                  Kéo thả ảnh Thời khóa biểu vào đây, hoặc bấm để chọn ảnh
                </p>
                <p className="ant-upload-hint" style={{ color: "#64748b", fontSize: 13 }}>
                  Hỗ trợ định dạng JPG, PNG, WebP (chụp từ điện thoại, bản scan hoặc tải từ Zalo/Facebook).
                </p>
              </Dragger>

              <Alert
                style={{ marginTop: 20 }}
                type="info"
                showIcon
                title="Lợi ích khi nhập bằng ảnh"
                description={
                  <ul style={{ margin: "4px 0 0", paddingLeft: 18, fontSize: 13 }}>
                    <li>
                      <strong>Tự động hóa hoàn toàn:</strong> Không cần gõ tay từng tiết học, tiết kiệm tối đa thời gian cho phụ huynh.
                    </li>
                    <li>
                      <strong>Cập nhật dễ dàng:</strong> Bất cứ khi nào con đổi thời khóa biểu (sang kỳ mới), chỉ cần gửi ảnh mới vào là lịch học sinh tự động cập nhật.
                    </li>
                    <li>
                      <strong>Kiểm soát linh hoạt:</strong> Sau khi AI quét xong, bạn hoàn toàn có thể kiểm tra và sửa lại tên môn hoặc giờ học trước khi lưu.
                    </li>
                  </ul>
                }
              />
            </>
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16, maxHeight: "70vh", overflowY: "auto", paddingRight: 4 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background: "#f1f5f9",
              padding: "10px 14px",
              borderRadius: 8,
            }}
          >
            <div>
              <strong style={{ fontSize: 15, color: "#0f172a" }}>
                {scanResult.title || "Thời khóa biểu đã trích xuất"}
              </strong>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                Nhận diện được <strong>{editableSlots.length}</strong> tiết học. Bạn có thể bấm trực tiếp vào các ô bên dưới để sửa tên môn nếu cần.
              </div>
            </div>
            {scanResult.image_url && (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Image
                  src={scanResult.image_url}
                  alt="Thời khóa biểu gốc"
                  width={64}
                  height={44}
                  style={{ objectFit: "cover", borderRadius: 4, border: "1px solid #cbd5e1" }}
                />
                <Button
                  size="small"
                  icon={<FileImageOutlined />}
                  onClick={() => window.open(scanResult.image_url, "_blank")}
                >
                  Xem ảnh gốc
                </Button>
              </div>
            )}
          </div>

          <Alert type="info" showIcon title="Kiểm tra giờ học trước khi áp dụng"
            description="Tên môn và tiết học được đọc từ ảnh. Giờ học bên dưới dùng khung giờ mặc định theo tiết, không phải giờ nhận diện từ ảnh. Sau khi lưu, bạn có thể chỉnh giờ trong Lịch học ở trường." />
          <Table
            size="small"
            bordered
            pagination={false}
            columns={columns}
            dataSource={dataSource}
            scroll={{ x: 750 }}
          />

          <div style={{ fontSize: 12, color: "#64748b", fontStyle: "italic", textAlign: "right" }}>
            * Các ô để trống (—) sẽ được tính là buổi nghỉ hoặc giờ rảnh của con.
          </div>
        </div>
      )}
    </Modal>
  );
}
