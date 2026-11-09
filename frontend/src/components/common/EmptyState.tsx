import type { ReactNode } from "react";
import { InboxOutlined } from "@ant-design/icons";

export function EmptyState({ title, description = "Chưa có dữ liệu nào", action, icon, compact = false }: { title?: string; description?: ReactNode; action?: ReactNode; icon?: ReactNode; compact?: boolean }) {
  return <div className={`empty-state ${compact ? "is-compact" : ""}`}>
    <div className="empty-state-icon" aria-hidden="true">{icon ?? <InboxOutlined />}</div>
    {title && <h3>{title}</h3>}<p>{description}</p>{action && <div className="empty-state-action">{action}</div>}
  </div>;
}
