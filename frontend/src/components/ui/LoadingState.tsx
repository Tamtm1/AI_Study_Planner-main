import { Skeleton } from "antd";

export function LoadingState({ compact = false }: { compact?: boolean }) {
  return <div className={`loading-panel ${compact ? "is-compact" : ""}`} role="status" aria-label="Đang tải dữ liệu">
    <Skeleton active title paragraph={{ rows: compact ? 2 : 5 }} />
  </div>;
}
