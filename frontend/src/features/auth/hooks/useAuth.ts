/**
 * useAuth hook — login/register with TanStack Query mutations
 */
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { App } from "antd";
import { isAxiosError } from "axios";
import { authApi } from "../api/authApi";
import { useAuthStore } from "../store/authStore";
import { publishSession } from "@/lib/session";

export class RegistrationProfileError extends Error {
  constructor() {
    super("Tài khoản đã được tạo, nhưng chưa tải được hồ sơ. Bạn hãy đăng nhập để tiếp tục.");
    this.name = "RegistrationProfileError";
  }
}

export function registrationErrorMessage(error: unknown): string {
  if (error instanceof RegistrationProfileError) return error.message;
  return isAxiosError(error) && error.response?.status === 429
    ? "Bạn đã gửi quá nhiều yêu cầu đăng ký. Hãy đợi một lúc rồi thử lại."
    : isAxiosError(error) && error.response?.status === 409
      ? "Email này đã có tài khoản. Hãy đăng nhập."
      : "Chưa hoàn tất đăng ký. Hãy kiểm tra kết nối. Nếu tài khoản đã được tạo, bạn có thể đăng nhập.";
}

export const useLogin = () => {
  const { message } = App.useApp();
  const { setAccessToken, setUser } = useAuthStore();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: async (tokens) => {
      setAccessToken(tokens.access_token, tokens.refresh_token);
      // Fetch user info
      const user = await authApi.getMe();
      setUser(user);
      publishSession({ type: "account-changed", userId: user.id });
      message.success("Đăng nhập thành công!");
      // Redirect by role
      if (user.role === "student") navigate("/student/dashboard");
      else if (user.role === "parent") navigate("/parent/dashboard");
      else navigate("/admin/users");
    },
    onError: (error) => {
      message.error(
        isAxiosError(error) && error.response?.status === 429
          ? "Bạn đã thử đăng nhập quá nhiều lần. Hãy đợi một lúc rồi thử lại."
          : isAxiosError(error) && error.response?.status === 401
            ? "Email hoặc mật khẩu không đúng"
            : "Không kết nối được dịch vụ đăng nhập. Hãy thử lại."
      );
    },
  });
};

export const useRegister = () => {
  const { message } = App.useApp();
  const { setAccessToken, setUser } = useAuthStore();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: authApi.register,
    onSuccess: async (tokens) => {
      setAccessToken(tokens.access_token, tokens.refresh_token);
      const user = await authApi.getMe().catch(() => {
        throw new RegistrationProfileError();
      });
      setUser(user);
      publishSession({ type: "account-changed", userId: user.id });
      message.success("Đăng ký thành công!");
      navigate(user.role === "parent" ? "/parent/dashboard" : "/student/dashboard");
    },
    onError: (error) => {
      message.error(registrationErrorMessage(error));
    },
  });
};
