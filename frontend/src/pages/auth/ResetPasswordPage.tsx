import { useEffect, useState } from "react";
import { Alert, Button, Form, Input, Result } from "antd";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { AuthLayout } from "@/features/auth/components/AuthLayout";
import { authApi } from "@/features/auth/api/authApi";
import { useAuthStore } from "@/features/auth/store/authStore";
import { queryClient } from "@/lib/queryClient";
import { publishSession } from "@/lib/session";

export default function ResetPasswordPage() {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "");
  useEffect(() => { window.history.replaceState(null, "", window.location.pathname); }, []);
  const reset = useMutation({ mutationFn: (password: string) => authApi.resetPassword(token, password),
    onSuccess: () => { useAuthStore.getState().logout(); queryClient.clear(); publishSession({ type: "signed-out" }); } });
  return <AuthLayout><div className="auth-form-content">
    <div className="auth-form-eyebrow">BẢO VỆ TÀI KHOẢN</div><h2>Đặt lại mật khẩu</h2>
    {reset.isSuccess ? <Result status="success" title="Đã đặt lại mật khẩu" subTitle="Đăng nhập lại bằng mật khẩu mới để tiếp tục." extra={<Link to="/login"><Button type="primary">Đăng nhập</Button></Link>} /> : !/^[A-Za-z0-9_-]{32,128}$/.test(token) ? <Alert showIcon type="warning" title="Liên kết không hợp lệ" description={<Link to="/forgot-password">Yêu cầu liên kết đặt lại mới</Link>} /> : <>
      <p className="auth-form-description">Chọn mật khẩu mới có ít nhất 8 ký tự.</p>
      <Form layout="vertical" requiredMark={false} onFinish={({ password }: { password: string }) => reset.mutate(password)}>
        <Form.Item name="password" label="Mật khẩu mới" rules={[{ required: true, min: 8, message: "Mật khẩu cần ít nhất 8 ký tự" }, { validator: (_, value: string) => !value || new TextEncoder().encode(value).length <= 72 ? Promise.resolve() : Promise.reject(new Error("Mật khẩu tối đa 72 byte UTF-8")) }]}><Input.Password autoComplete="new-password" /></Form.Item>
        <Form.Item name="confirm" label="Nhập lại mật khẩu" dependencies={["password"]} rules={[{ required: true, message: "Nhập lại mật khẩu mới" }, ({ getFieldValue }) => ({ validator: (_, value) => !value || value === getFieldValue("password") ? Promise.resolve() : Promise.reject(new Error("Hai mật khẩu chưa khớp")) })]}><Input.Password autoComplete="new-password" /></Form.Item>
        {reset.isError && <Alert showIcon type="error" title="Chưa đặt lại được mật khẩu" description="Liên kết có thể đã hết hạn hoặc đã dùng. Hãy thử lại khi có kết nối hoặc yêu cầu liên kết mới." style={{ marginBottom: 20 }} />}
        <Button type="primary" className="auth-submit" block htmlType="submit" loading={reset.isPending}>Lưu mật khẩu mới</Button>
      </Form>
    </>}
    <div className="auth-switch"><Link to="/forgot-password">Yêu cầu liên kết mới</Link></div>
  </div></AuthLayout>;
}
