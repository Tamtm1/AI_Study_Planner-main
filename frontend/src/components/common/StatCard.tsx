import type { ReactNode } from "react";

interface StatCardProps {
  title: string; value: string | number; suffix?: string; icon: ReactNode; subtitle?: string;
  tone?: "mint" | "peach" | "blue" | "lavender" | "rose";
  iconBgColor?: string; trendText?: string; trendPositive?: boolean;
}

export function StatCard({ title, value, suffix, icon, subtitle, tone = "mint" }: StatCardProps) {
  return <div className="stat-card" data-tone={tone}>
    <div className="stat-card-top"><span>{title}</span><span className="stat-icon" aria-hidden="true">{icon}</span></div>
    <div className="stat-value">{value}{suffix && <small>{suffix}</small>}</div>
    {subtitle && <p className="stat-caption">{subtitle}</p>}
  </div>;
}
