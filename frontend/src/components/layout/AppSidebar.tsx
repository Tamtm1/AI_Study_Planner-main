import { Layout, Menu } from "antd";
import { BarChartOutlined, CalendarOutlined, CheckCircleOutlined, DashboardOutlined, FlagOutlined, ReadOutlined, ScheduleOutlined, RiseOutlined } from "@ant-design/icons";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/authStore";
import { useThemeStore } from "@/features/theme/themeStore";

export const AppSidebar = ({ collapsed, onCollapse }: { collapsed: boolean; onCollapse: (collapsed: boolean) => void }) => {
  const { user } = useAuthStore();
  const { isDark } = useThemeStore();
  const navigate = useNavigate();
  const location = useLocation();
  const isStudent = user?.role === "student";
  const isNarrow = window.matchMedia("(max-width: 991px)").matches;
  const collapsedWidth = isNarrow ? 0 : 72;
  const go = (path: string) => { navigate(path); if (isNarrow) onCollapse(true); };
  const menu = isStudent ? [
    { key: "/student/dashboard", icon: <DashboardOutlined />, label: "Tổng quan" },
    { key: "/student/study-plan", icon: <ReadOutlined />, label: "Kế hoạch học tập AI" },
    { key: "/student/calendar", icon: <CalendarOutlined />, label: "Thời khóa biểu tuần" },
    { key: "/student/tasks", icon: <CheckCircleOutlined />, label: "Nhiệm vụ & Ôn tập" },
    { key: "/student/curriculum", icon: <ReadOutlined />, label: "Chương trình học" },
  ] : [
    { key: "/parent/dashboard", icon: <DashboardOutlined />, label: "Tổng quan học tập" },
    { key: "/parent/goals", icon: <FlagOutlined />, label: "Mục tiêu rèn luyện" },
    { key: "/parent/timetable", icon: <ScheduleOutlined />, label: "Lịch học & Lớp thêm" },
    { key: "/parent/monitor", icon: <BarChartOutlined />, label: "Giám sát & Báo cáo" },
  ];
  const selected = location.pathname.includes("/parent/students/") ? "/parent/dashboard" : location.pathname;
  return <Layout.Sider className="app-sidebar" trigger={null} breakpoint="lg" collapsedWidth={collapsedWidth}
    collapsed={collapsed} onCollapse={onCollapse} onBreakpoint={onCollapse} theme={isDark ? "dark" : "light"} width={240}>
    <div className="sidebar-inner">
      <div className="sidebar-section-label">{isStudent ? "Không gian học sinh" : "Cổng phụ huynh"}</div>
      <nav aria-label="Điều hướng chính"><Menu mode="inline" inlineCollapsed={collapsed && !isNarrow} theme={isDark ? "dark" : "light"} selectedKeys={[selected]} items={menu.map(item => ({ ...item, onClick: () => go(item.key) }))} /></nav>
      <div className="sidebar-note"><div className="sidebar-note-icon"><RiseOutlined /></div><strong>{isStudent ? "Tiến bộ từng ngày" : "Một kế hoạch vừa sức"}</strong><p>{isStudent ? "Học một chút, nghỉ một chút. Sự đều đặn tạo nên khác biệt." : "Cân bằng việc học, giờ nghỉ và những hoạt động con yêu thích."}</p><span>LỚP 6 – 9 · HỌC VÀ ÔN TẬP</span></div>
      <div className="sidebar-footer"><span className="sidebar-status-dot" />Theo nhịp học của riêng bạn</div>
    </div>
  </Layout.Sider>;
};
