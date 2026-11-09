import { theme as antTheme, type ThemeConfig } from "antd";

/**
 * Unified Ant Design 5 Theme Configuration with Light & Dark mode support
 * Restored from reference commit 6f8914e.
 */
export const getAntdTheme = (isDark: boolean): ThemeConfig => ({
  algorithm: isDark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
  token: {
    colorPrimary: "#4361ee",
    colorPrimaryHover: "#3751d4",
    colorPrimaryActive: "#2d42b5",
    colorSuccess: "#2dc653",
    colorWarning: "#f7b731",
    colorError: "#e63946",
    colorInfo: "#4cc9f0",

    colorText: isDark ? "#f1f5f9" : "#1e293b",
    colorTextSecondary: isDark ? "#94a3b8" : "#64748b",
    colorTextTertiary: isDark ? "#64748b" : "#94a3b8",
    colorTextLightSolid: "#ffffff",
    colorBorder: isDark ? "#334155" : "#e2e8f0",
    colorBorderSecondary: isDark ? "#1e293b" : "#f1f5f9",
    colorBgContainer: isDark ? "#1e293b" : "#ffffff",
    colorBgElevated: isDark ? "#1e293b" : "#ffffff",
    colorBgLayout: isDark ? "#0b0f19" : "#f8fafc",
    colorFillAlter: isDark ? "#141c2e" : "#f8fafc",

    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: 14,
    borderRadius: 8,
    borderRadiusLG: 12,
    borderRadiusSM: 6,
    controlHeight: 38,
    controlHeightLG: 44,
    controlHeightSM: 30,
    boxShadow: isDark
      ? "0 4px 20px rgba(0, 0, 0, 0.4)"
      : "0 4px 20px rgba(67, 97, 238, 0.06)",
  },
  components: {
    Layout: {
      headerBg: isDark ? "#0f172a" : "#ffffff",
      siderBg: isDark ? "#0f172a" : "#ffffff",
      bodyBg: isDark ? "#0b0f19" : "#f8fafc",
    },
    Button: {
      controlHeight: 38,
      controlHeightLG: 44,
      controlHeightSM: 30,
      borderRadius: 8,
      fontWeight: 600,
      paddingInline: 18,
      defaultBorderColor: isDark ? "#334155" : "#e2e8f0",
      defaultColor: isDark ? "#e2e8f0" : "#334155",
      defaultBg: isDark ? "#1e293b" : "#ffffff",
    },
    Card: {
      borderRadiusLG: 12,
      paddingLG: 20,
      headerHeight: 52,
      colorBgContainer: isDark ? "#1e293b" : "#ffffff",
      colorBorderSecondary: isDark ? "#334155" : "#f1f5f9",
    },
    Table: {
      headerBg: isDark ? "#1e293b" : "#f8fafc",
      headerColor: isDark ? "#cbd5e1" : "#475569",
      headerSplitColor: "transparent",
      rowHoverBg: isDark ? "#334155" : "#f8faff",
      borderRadius: 10,
      padding: 14,
    },
    Modal: {
      borderRadiusLG: 14,
      headerBg: isDark ? "#1e293b" : "#ffffff",
      contentBg: isDark ? "#1e293b" : "#ffffff",
      titleFontSize: 17,
    },
    Drawer: {
      borderRadius: 14,
      colorBgElevated: isDark ? "#1e293b" : "#ffffff",
    },
    Menu: {
      itemHeight: 40,
      itemBorderRadius: 8,
      itemMarginBlock: 4,
      itemBg: "transparent",
      itemSelectedBg: isDark ? "rgba(67, 97, 238, 0.2)" : "#eef1fe",
      itemSelectedColor: "#4361ee",
      darkItemBg: "transparent",
      darkItemColor: "#94a3b8",
      darkItemHoverBg: "#1e293b",
      darkItemSelectedBg: "rgba(67, 97, 238, 0.25)",
      darkItemSelectedColor: "#818cf8",
      darkSubMenuItemBg: "transparent",
    },
    Input: {
      controlHeight: 38,
      borderRadius: 8,
      colorBgContainer: isDark ? "#0f172a" : "#ffffff",
      colorBorder: isDark ? "#334155" : "#d9d9d9",
    },
    Select: {
      controlHeight: 38,
      borderRadius: 8,
      colorBgContainer: isDark ? "#0f172a" : "#ffffff",
    },
    Tag: {
      borderRadiusSM: 6,
      fontSize: 12,
    },
    Tabs: {
      titleFontSize: 14,
      horizontalItemGutter: 24,
    },
    Segmented: {
      itemSelectedBg: isDark ? "#334155" : "#ffffff",
    },
  },
});

export const antdTheme = getAntdTheme(false);
