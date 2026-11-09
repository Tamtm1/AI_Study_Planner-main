import { Alert, App, Button, Form, Input } from "antd";
import { LockOutlined } from "@ant-design/icons";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { authApi } from "../api/authApi";
import { useAuthStore } from "../store/authStore";
import { queryClient } from "@/lib/queryClient";
import { publishSession } from "@/lib/session";

export function PasswordChangeForm() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const change = useMutation({ mutationFn: ({ current, password }: { current: string; password: string }) => authApi.changePassword(current, password),
    onSuccess: () => { useAuthStore.getState().logout(); queryClient.clear(); publishSession({ type: "signed-out" }); message.success("Đã đổi mật khẩu. Vui lòng đăng nhập lại."); navigate("/login", { replace: true }); } });
  const error = isAxiosError(change.error) ? change.error.response?.data?.detail : null;
  return <Form layout="vertical" requiredMark={false} onFinish={(values: { current: string; password: string }) => change.mutate(values)}>
    <p className="panel-intro">Sau khi đổi mật khẩu, hãy đăng nhập lại trên các thiết bị của bạn.</p>
    <Form.Item name="current" label="Mật khẩu hiện tại" rules={[{ required: true, message: "Nhập mật khẩu hiện tại" }]}><Input.Password autoComplete="current-password" /></Form.Item>
    <Form.Item name="password" label="Mật khẩu mới" rules={[{ required: true, min: 8, message: "Mật khẩu cần ít nhất 8 ký tự" }, { validator: (_, value: string) => !value || new TextEncoder().encode(value).length <= 72 ? Promise.resolve() : Promise.reject(new Error("Mật khẩu tối đa 72 byte UTF-8")) }]}><Input.Password autoComplete="new-password" /></Form.Item>
    <Form.Item name="confirm" label="Nhập lại mật khẩu mới" dependencies={["password"]} rules={[{ required: true, message: "Nhập lại mật khẩu mới" }, ({ getFieldValue }) => ({ validator: (_, value) => !value || value === getFieldValue("password") ? Promise.resolve() : Promise.reject(new Error("Hai mật khẩu chưa khớp")) })]}><Input.Password autoComplete="new-password" /></Form.Item>
    {change.isError && <Alert type="error" showIcon style={{ marginBottom: 20 }} title={error === "Incorrect current password" ? "Mật khẩu hiện tại chưa đúng" : error === "New password must differ from the current password" ? "Hãy chọn mật khẩu khác mật khẩu hiện tại" : "Chưa đổi được mật khẩu. Kiểm tra kết nối và thử lại."} />}
    <Button type="primary" aria-label="Đổi mật khẩu" icon={<LockOutlined />} htmlType="submit" loading={change.isPending}>Đổi mật khẩu</Button>
  </Form>;
}
