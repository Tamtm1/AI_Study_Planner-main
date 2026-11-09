import React from "react";
import { Button as AntButton } from "antd";
import type { ButtonProps as AntButtonProps } from "antd";

export interface AppButtonProps extends Omit<AntButtonProps, "variant"> {
  variant?: "primary" | "secondary" | "danger" | "text" | "gradient";
}

export const AppButton: React.FC<AppButtonProps> = ({
  variant = "secondary",
  style,
  children,
  ...props
}) => {
  let customStyle: React.CSSProperties = { ...style };

  if (variant === "gradient") {
    customStyle = {
      background: "linear-gradient(135deg, #4361ee 0%, #7209b7 100%)",
      color: "#ffffff",
      border: "none",
      boxShadow: "0 4px 14px rgba(67, 97, 238, 0.25)",
      ...style,
    };
  }

  const antType =
    variant === "primary" || variant === "gradient"
      ? "primary"
      : variant === "danger"
      ? "primary"
      : variant === "text"
      ? "text"
      : "default";

  return (
    <AntButton
      type={antType}
      danger={variant === "danger"}
      style={customStyle}
      {...props}
    >
      {children}
    </AntButton>
  );
};
