import { useLocation, useNavigate } from "react-router-dom";
import { App, Avatar, Dropdown, Tooltip } from "antd";
import { DownOutlined, HomeOutlined, LogoutOutlined, MenuOutlined, MoonOutlined, SunOutlined, UserOutlined } from "@ant-design/icons";
import { useAuthStore } from "@/features/auth/store/authStore";
import { useThemeStore } from "@/features/theme/themeStore";
import { authApi } from "@/features/auth/api/authApi";
import { publishSession } from "@/lib/session";
import { queryClient } from "@/lib/queryClient";
import { ROUTES } from "@/router/routes";
import { Brand } from "@/components/ui/Brand";

const pageNames: Record<string, string> = {
  "/parent/dashboard": "Tổng quan", "/parent/goals": "Mục tiêu rèn luyện", "/parent/timetable": "Lịch và giờ rảnh",
  "/parent/monitor": "Báo cáo tiến độ", "/parent/profile": "Hồ sơ tài khoản",
  "/student/dashboard": "Tổng quan", "/student/study-plan": "Kế hoạch học tập", "/student/calendar": "Lịch tuần",
  "/student/tasks": "Phiên học", "/student/curriculum": "Chương trình học", "/student/profile": "Hồ sơ tài khoản",
};

export const AppHeader = ({ collapsed, onToggleCollapse }: { collapsed: boolean; onToggleCollapse: () => void }) => {
  const { message } = App.useApp();
  const { user, logout } = useAuthStore();
  const { isDark, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const handleLogout = async () => {
    try {
      await authApi.logout(); logout(); queryClient.clear(); publishSession({ type: "signed-out" }); navigate("/login");
    } catch { message.error("Không thể đăng xuất lúc này. Vui lòng thử lại."); }
  };
  const items = [
    { key: "profile", label: "Hồ sơ tài khoản", icon: <UserOutlined />, onClick: () => navigate(user?.role === "parent" ? ROUTES.PARENT.PROFILE : ROUTES.STUDENT.PROFILE) },
    { key: "logout", label: "Đăng xuất", icon: <LogoutOutlined />, danger: true, onClick: () => { void handleLogout(); } },
  ];
  return <header className="app-header-fixed">
    <div className="app-header-start">
      <button type="button" className="app-mobile-menu-button icon-button" onClick={onToggleCollapse} aria-label={collapsed ? "Mở menu" : "Đóng menu"} aria-expanded={!collapsed}><MenuOutlined /></button>
      <div className="app-header-brand" style={{ cursor: "pointer" }} onClick={() => navigate(user?.role === "student" ? "/student/dashboard" : "/parent/dashboard")}>
        <Brand />
      </div>
      <div className="header-breadcrumb"><HomeOutlined /><span>{user?.role === "student" ? "Không gian học tập" : "Không gian phụ huynh"}</span><span className="breadcrumb-divider">/</span><strong>{pageNames[pathname] ?? "Thiết lập kế hoạch"}</strong></div>
    </div>
    <div className="app-header-end">
      <span className="header-date">{new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "long" }).format(new Date())}</span>
      <Tooltip title={isDark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"}>
        <button type="button" className="icon-button" onClick={toggleTheme} aria-label="Toggle Theme">{isDark ? <SunOutlined style={{ color: "#f59e0b" }} /> : <MoonOutlined style={{ color: "#4361ee" }} />}</button>
      </Tooltip>
      <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
        <button type="button" className="header-profile" aria-label="Menu tài khoản">
          <Avatar src={user?.avatarUrl} className="profile-avatar">{user?.fullName?.trim().split(/\s+/).at(-1)?.[0] ?? <UserOutlined />}</Avatar>
          <span className="app-header-user-label"><strong>{user?.fullName || "Người dùng"}</strong><small>{user?.role === "student" ? "Học sinh" : "Phụ huynh"}</small></span>
          <DownOutlined className="profile-chevron" />
        </button>
      </Dropdown>
    </div>
  </header>;
};
