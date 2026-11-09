import React from "react";
import { Typography } from "antd";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

/**
 * Standardized Section Header
 * Strictly < 200 lines.
 */
export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  action,
}) => {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
        flexWrap: "wrap",
        gap: 12,
      }}
    >
      <div>
        <Typography.Title level={4} style={{ margin: 0, color: "var(--text-primary)", fontWeight: 700 }}>
          {title}
        </Typography.Title>
        {subtitle && (
          <Typography.Text style={{ color: "var(--text-secondary)", fontSize: 13 }}>
            {subtitle}
          </Typography.Text>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
};
