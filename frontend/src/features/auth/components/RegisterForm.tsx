import { Alert, Form, Input } from "antd";
import { LockOutlined, MailOutlined, UserOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import { AppButton } from "@/components/common/AppButton";
import { RegistrationProfileError, registrationErrorMessage, useRegister } from "../hooks/useAuth";

export const RegisterForm = () => {
  const register = useRegister();
  const accountCreated = register.error instanceof RegistrationProfileError;

  const onFinish = (values: { fullName: string; email: string; password: string }) => {
    if (register.isPending || accountCreated) return;
    register.mutate({
      full_name: values.fullName,
      email: values.email,
      password: values.password,
      role: "parent",
    });
  };

  return (
    <div className="auth-form-content">
      <div className="auth-form-eyebrow">BẮT ĐẦU CÙNG STUDYPLANNER</div>
      <h2>Tạo tài khoản phụ huynh</h2>
      <p className="auth-form-description">Thiết lập lịch học và theo dõi tiến độ cho con trong một nơi.</p>

      <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
        <Form.Item name="fullName" label="Họ và tên" rules={[{ required: true, whitespace: true, message: "Nhập họ tên" }]}>
          <Input autoComplete="name" prefix={<UserOutlined />} placeholder="Ví dụ: Nguyễn Minh Khôi" />
        </Form.Item>

        <Form.Item name="email" label="Địa chỉ Email" rules={[{ required: true, type: "email", message: "Nhập email hợp lệ" }]}>
          <Input autoComplete="email" prefix={<MailOutlined />} placeholder="name@example.com" />
        </Form.Item>

        <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, min: 8, message: "Tối thiểu 8 ký tự" }]}>
          <Input.Password autoComplete="new-password" prefix={<LockOutlined />} placeholder="Tối thiểu 8 ký tự" />
        </Form.Item>

        {register.isError && <Alert showIcon type={accountCreated ? "warning" : "error"}
          title={registrationErrorMessage(register.error)} style={{ marginBottom: 16 }} />}

        <AppButton className="auth-submit" variant="gradient" htmlType="submit" loading={register.isPending} disabled={accountCreated} block>
          Tạo tài khoản phụ huynh
        </AppButton>
      </Form>

      <div className="auth-switch">
        Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
      </div>
      <p className="auth-account-note">Học sinh đăng nhập bằng tài khoản được phụ huynh cấp trong hồ sơ học sinh.</p>
    </div>
  );
};
