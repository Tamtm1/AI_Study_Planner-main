import { Form, Input } from "antd";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import { AppButton } from "@/components/common/AppButton";
import { useLogin } from "../hooks/useAuth";

export const LoginForm = () => {
  const login = useLogin();

  const onFinish = (values: { email: string; password: string }) => {
    login.mutate(values);
  };

  return (
    <div className="auth-form-content">
      <div className="auth-form-eyebrow">CHÀO MỪNG BẠN TRỞ LẠI</div>
      <h2>Đăng nhập</h2>
      <p className="auth-form-description">Phụ huynh và học sinh dùng tài khoản của mình để tiếp tục học tập.</p>

      <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
        <Form.Item name="email" label="Địa chỉ Email" rules={[{ required: true, type: "email", message: "Vui lòng nhập email hợp lệ" }]}>
          <Input autoComplete="email" prefix={<MailOutlined />} placeholder="name@example.com" />
        </Form.Item>
        <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: "Vui lòng nhập mật khẩu" }]}>
          <Input.Password autoComplete="current-password" prefix={<LockOutlined />} placeholder="Nhập mật khẩu" />
        </Form.Item>
        <div style={{ textAlign: "right", marginBottom: 20 }}><Link to="/forgot-password">Quên mật khẩu?</Link></div>

        <AppButton className="auth-submit" variant="gradient" htmlType="submit" loading={login.isPending} block>
          Đăng Nhập Ngay
        </AppButton>
      </Form>

      <div className="auth-switch">
        Phụ huynh chưa có tài khoản? <Link to="/register">Đăng ký tài khoản phụ huynh</Link>
      </div>
      <p className="auth-account-note">
        Học sinh dùng email và mật khẩu do phụ huynh cấp trong hồ sơ học sinh.
      </p>
    </div>
  );
};
