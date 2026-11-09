import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Avatar, Button, Card, Form, Input, Tag } from "antd";
import { SaveOutlined, UserOutlined } from "@ant-design/icons";
import { profileApi } from "@/features/auth/api/profileApi";
import { useAuthStore } from "@/features/auth/store/authStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { LoadingState } from "@/components/ui/LoadingState";
import { PasswordChangeForm } from "@/features/auth/components/PasswordChangeForm";

interface ProfileFields { full_name:string; phone:string }
export default function ProfilePage() {
  const { message } = App.useApp();
  const [form] = Form.useForm<ProfileFields>();
  const client = useQueryClient();
  const setUser = useAuthStore(state => state.setUser);
  const profile = useQuery({queryKey:["profile","me"],queryFn:profileApi.me});
  useEffect(() => { if(profile.data) form.setFieldsValue({full_name:profile.data.full_name,phone:profile.data.phone ?? ""}); },[form,profile.data]);
  const save = useMutation({mutationFn:(fields:ProfileFields) => profileApi.update({full_name:fields.full_name.trim(),phone:fields.phone?.trim() || null}),onSuccess:updated => {
    client.setQueryData(["profile","me"],updated);setUser({id:updated.id,email:updated.email,fullName:updated.full_name,role:updated.role});
    void client.invalidateQueries({queryKey:["student"]});void client.invalidateQueries({queryKey:["students"]});void client.invalidateQueries({queryKey:["parent-dashboard"]});void client.invalidateQueries({queryKey:["student-dashboard"]});
    message.success("Đã lưu hồ sơ");
  }});
  if(profile.isLoading) return <LoadingState />;
  if(profile.isError || !profile.data) return <Alert type="error" showIcon title="Không tải được hồ sơ" action={<Button onClick={() => void profile.refetch()}>Thử lại</Button>} />;
  return <div className="page-stack"><PageHeader eyebrow="THÔNG TIN CỦA BẠN" title="Hồ sơ tài khoản" description="Cập nhật tên và thông tin liên hệ để việc học luôn được kết nối." />
    <div className="profile-grid"><Card><div className="profile-overview"><Avatar size={80} className="profile-avatar">{profile.data.full_name.trim().split(/\s+/).at(-1)?.[0] ?? <UserOutlined />}</Avatar><h2>{profile.data.full_name}</h2><p>{profile.data.email}</p><Tag color="cyan">{profile.data.role === "parent" ? "Phụ huynh" : "Học sinh"}</Tag></div><p className="muted" style={{fontSize:12,textAlign:"center",margin:0}}>Email này được dùng để đăng nhập tài khoản.</p></Card>
      <Card title="Thông tin cá nhân"><Form form={form} layout="vertical" onFinish={fields => save.mutate(fields)}><Form.Item name="full_name" label="Họ và tên" rules={[{required:true,whitespace:true,message:"Nhập họ và tên"},{max:255}]}><Input maxLength={255} autoComplete="name" /></Form.Item><Form.Item name="phone" label="Số điện thoại" rules={[{max:30}]}><Input maxLength={30} autoComplete="tel" placeholder="Không bắt buộc" /></Form.Item>{save.isError && <Alert type="error" showIcon title="Không lưu được hồ sơ. Vui lòng thử lại." style={{marginBottom:20}} />}<Button type="primary" htmlType="submit" loading={save.isPending} icon={<SaveOutlined />}>Lưu thay đổi</Button></Form></Card>
    </div>
    <Card title="Mật khẩu và bảo mật"><div style={{ maxWidth: 520 }}><PasswordChangeForm /></div></Card>
  </div>;
}
