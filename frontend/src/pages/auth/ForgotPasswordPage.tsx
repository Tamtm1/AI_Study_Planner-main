import { useState } from "react";
import { Alert, Button, Form, Input } from "antd";
import { MailOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { AuthLayout } from "@/features/auth/components/AuthLayout";
import { authApi } from "@/features/auth/api/authApi";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const request = useMutation({ mutationFn: authApi.forgotPassword, onSuccess: () => setSent(true) });
  return <AuthLayout><div className="auth-form-content">
    <div className="auth-form-eyebrow">LẤY LẠI QUYỀN TRUY CẬP</div><h2>Quên mật khẩu</h2>
    <p className="auth-form-description">Nhập email tài khoản phụ huynh để nhận liên kết đặt lại mật khẩu.</p>
    {sent ? <Alert showIcon type="success" title="Đã tiếp nhận yêu cầu" description="Nếu email thuộc tài khoản phụ huynh đang hoạt động, bạn sẽ nhận được liên kết đặt lại mật khẩu. Kiểm tra cả thư mục thư rác." /> : <Form layout="vertical" requiredMark={false} onFinish={({ email }: { email: string }) => request.mutate(email)}>
      <Form.Item name="email" label="Địa chỉ Email" rules={[{ required: true, type: "email", message: "Nhập email hợp lệ" }]}><Input autoComplete="email" prefix={<MailOutlined />} placeholder="name@example.com" /></Form.Item>
      {request.isError && <Alert showIcon type="error" title="Chưa gửi được yêu cầu" description="Vui lòng kiểm tra kết nối hoặc chờ một lúc rồi thử lại." style={{ marginBottom: 20 }} />}
      <Button className="auth-submit" type="primary" block htmlType="submit" loading={request.isPending}>Gửi liên kết đặt lại</Button>
    </Form>}
    <p className="auth-account-note">Học sinh quên mật khẩu hãy nhờ phụ huynh đặt lại trong hồ sơ học sinh.</p>
    <div className="auth-switch"><Link to="/login">Quay lại đăng nhập</Link></div>
  </div></AuthLayout>;
}
