import { Button } from "antd";
import { ArrowRightOutlined, CompassOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/authStore";
import { Brand } from "@/components/ui/Brand";

export default function NotFoundPage() {
  const navigate = useNavigate();
  const { isAuthenticated,user } = useAuthStore();
  const home = () => navigate(!isAuthenticated ? "/login" : user?.role === "parent" ? "/parent/dashboard" : "/student/dashboard");
  return <main className="not-found-page"><Brand /><div className="not-found-content"><span className="not-found-art" aria-hidden="true"><CompassOutlined /></span><span className="eyebrow">TRANG KHÔNG TỒN TẠI · 404</span><h1>Có vẻ bạn đang đi lạc.</h1><p>Đường dẫn này đã thay đổi hoặc chưa có trên StudyPlanner. Trở về tổng quan để tiếp tục hành trình học tập.</p><Button type="primary" icon={<ArrowRightOutlined />} onClick={home}>Về trang chủ</Button></div></main>;
}
