import { Spin } from "antd";

interface BootstrappingScreenProps {
  isDark?: boolean;
  message?: string;
  subMessage?: string;
}

export const BootstrappingScreen = ({
  isDark = false,
  message = "Đang khởi động hệ thống...",
  subMessage = "Vui lòng chờ trong giây lát",
}: BootstrappingScreenProps) => {
  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: isDark ? "#0b0f19" : "#f8fafc",
        padding: "24px",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "18px",
          textAlign: "center",
        }}
      >
        <Spin size="large" />
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div
            style={{
              fontSize: "16px",
              fontWeight: 600,
              color: isDark ? "#f1f5f9" : "#1e293b",
              letterSpacing: "0.2px",
            }}
          >
            {message}
          </div>
          {subMessage ? (
            <div
              style={{
                fontSize: "13px",
                color: isDark ? "#94a3b8" : "#64748b",
              }}
            >
              {subMessage}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

