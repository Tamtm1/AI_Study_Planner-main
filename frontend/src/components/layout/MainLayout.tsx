import { Layout } from "antd";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { AppHeader } from "./AppHeader";
import { AppSidebar } from "./AppSidebar";

const { Content } = Layout;

export const MainLayout = () => {
  const [collapsed, setCollapsed] = useState(() => window.matchMedia("(max-width: 991px)").matches);

  return (
    <Layout className="app-shell" style={{ minHeight: "100vh", background: "var(--bg-canvas)" }}>
      <a className="skip-link" href="#main-content">Đến nội dung chính</a>
      <AppHeader
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
      />
      <Layout className="app-workspace" style={{ background: "transparent" }}>
        <AppSidebar
          collapsed={collapsed}
          onCollapse={setCollapsed}
        />
        {!collapsed && (
          <button
            type="button"
            className="sidebar-backdrop"
            aria-label="Đóng bảng điều hướng"
            onClick={() => setCollapsed(true)}
          />
        )}
        <Content id="main-content" className="app-main-content">
          <Outlet />
          <footer className="app-content-footer">
            <span>AI Study Planner</span>
            <span>Mỗi ngày một chút, tiến bộ từng bước.</span>
          </footer>
        </Content>
      </Layout>
    </Layout>
  );
};
