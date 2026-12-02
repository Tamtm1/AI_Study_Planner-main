import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Select, Tabs } from "antd";
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  AppstoreOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  CoffeeOutlined,
  ReadOutlined,
  SettingOutlined,
} from "@ant-design/icons";
import { studentsApi } from "@/features/students/api/studentsApi";
import type { ScheduleKind } from "@/features/students/api/plannerInputsApi";
import { SchedulePanel } from "@/features/students/components/SchedulePanel";
import { MasterScheduleView } from "@/features/students/components/MasterScheduleView";
import { PageHeader } from "@/components/ui/PageHeader";
import { LoadingState } from "@/components/ui/LoadingState";
import { MobileTabSelect } from "@/components/ui/MobileTabSelect";
import { EmptyState } from "@/components/common/EmptyState";

type TimetableTabKey = "overview" | ScheduleKind;

const tabItemsConfig: { key: TimetableTabKey; label: string; icon: any }[] = [
  { key: "overview", label: "Toàn bộ lịch (Tổng quan)", icon: AppstoreOutlined },
  { key: "school-schedule", label: "Lịch học ở trường", icon: ReadOutlined },
  { key: "extra-classes", label: "Lớp học thêm", icon: CalendarOutlined },
  { key: "availability", label: "Thời gian có thể học", icon: ClockCircleOutlined },
  { key: "blocked-times", label: "Ăn, nghỉ và việc khác", icon: CoffeeOutlined },
];

const scheduleSequence: ScheduleKind[] = [
  "school-schedule",
  "extra-classes",
  "availability",
  "blocked-times",
];

export default function TimetablePage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const setupShellRef = useRef<HTMLDivElement>(null);
  const initialTab = (params.get("tab") as TimetableTabKey) || "overview";
  const [activeTab, setActiveTab] = useState<TimetableTabKey>(initialTab);

  const students = useQuery({ queryKey: ["students"], queryFn: studentsApi.list });
  const active =
    students.data?.find((student) => student.id === params.get("student")) ?? students.data?.[0];

  const handleTabChange = (key: string) => {
    const tab = tabItemsConfig.find((item) => item.key === key);
    if (!tab) return;
    setActiveTab(tab.key);
    const next = new URLSearchParams(params);
    next.set("tab", tab.key);
    setParams(next, { replace: true });
    window.requestAnimationFrame(() => setupShellRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    }));
  };

  const renderScheduleNavigation = () => {
    const scheduleIndex = activeTab === "overview" ? -1 : scheduleSequence.indexOf(activeTab);
    const previousKind = scheduleIndex > 0 ? scheduleSequence[scheduleIndex - 1] : null;
    const nextKind = scheduleIndex < scheduleSequence.length - 1
      ? scheduleSequence[scheduleIndex + 1]
      : null;
    const nextLabel = nextKind
      ? tabItemsConfig.find((item) => item.key === nextKind)?.label ?? "Lịch tiếp theo"
      : "Giới hạn học";

    return (
      <div className="setup-flow-footer">
        <p className="setup-flow-hint">
          Bạn có thể quay lại chỉnh sửa lịch bất cứ lúc nào.
        </p>
        <div className="setup-flow-actions">
          {previousKind && (
            <Button onClick={() => handleTabChange(previousKind)}>
              <ArrowLeftOutlined /> Quay lại: {tabItemsConfig.find((item) => item.key === previousKind)?.label}
            </Button>
          )}
          <Button
            type="primary"
            onClick={() => {
              if (nextKind) {
                handleTabChange(nextKind);
              } else if (active) {
                navigate(`/parent/students/${active.id}/setup?tab=settings`);
              }
            }}
          >
            {activeTab === "overview" ? "Nhập lịch học" : `Tiếp theo: ${nextLabel}`} <ArrowRightOutlined />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="CÂN BẰNG HỌC TẬP VÀ SINH HOẠT"
        title="Lịch học và thời gian biểu"
        description="Nhập lịch cố định, giờ học thêm và thời gian con có thể tự học. Xem bức tranh toàn cảnh một tuần của con."
        action={
          <Select
            aria-label="Chọn học sinh"
            style={{ minWidth: 220, maxWidth: "100%" }}
            placeholder="Chọn học sinh"
            loading={students.isLoading}
            value={active?.id}
            onChange={(id) => {
              const next = new URLSearchParams(params);
              next.set("student", id);
              setParams(next);
            }}
            options={(students.data ?? []).map((student) => ({
              value: student.id,
              label: student.full_name,
            }))}
          />
        }
      />

      {students.isLoading ? (
        <LoadingState />
      ) : students.isError ? (
        <Alert
          type="error"
          showIcon
          title="Không tải được danh sách học sinh"
          action={<Button onClick={() => void students.refetch()}>Thử lại</Button>}
        />
      ) : active ? (
        <>
          <div className="week-summary">
            <div>
              <strong>Giấc ngủ và giới hạn thời gian học</strong>
              <p className="muted" style={{ fontSize: 12, margin: "4px 0 0" }}>
                Đặt số phút học tối đa mỗi ngày, thời lượng phiên và thời gian nghỉ ngơi.
              </p>
            </div>
            <Button
              icon={<SettingOutlined />}
              onClick={() => navigate(`/parent/students/${active.id}/setup?tab=settings`)}
            >
              Giới hạn học
            </Button>
          </div>

          <div className="setup-shell" ref={setupShellRef}>
            <MobileTabSelect
              label="Loại lịch"
              value={activeTab}
              onChange={handleTabChange}
              options={tabItemsConfig.map((item) => ({
                value: item.key,
                label: item.label,
              }))}
            />

            <Tabs
              className="setup-schedule-tabs"
              activeKey={activeTab}
              onChange={handleTabChange}
              items={tabItemsConfig.map((item) => {
                const Icon = item.icon;
                return {
                  key: item.key,
                  label: item.label,
                  icon: <Icon aria-hidden="true" />,
                  children:
                    item.key === "overview" ? (
                      <MasterScheduleView
                        studentId={active.id}
                        onNavigateTab={(k) => handleTabChange(k)}
                      />
                    ) : (
                      <SchedulePanel
                        key={`${active.id}-${item.key}`}
                        studentId={active.id}
                        kind={item.key as ScheduleKind}
                      />
                    ),
                };
              })}
            />
            {renderScheduleNavigation()}
          </div>
        </>
      ) : (
        <Card>
          <EmptyState
            title="Chưa có hồ sơ học sinh"
            description="Thêm hồ sơ để bắt đầu nhập lịch học."
            action={
              <Button type="primary" onClick={() => navigate("/parent/dashboard")}>
                Thêm hồ sơ học sinh
              </Button>
            }
          />
        </Card>
      )}
    </div>
  );
}
