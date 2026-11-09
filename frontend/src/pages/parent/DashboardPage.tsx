import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Avatar, Button, Card, Form, Input, Popconfirm, Select, Tag } from "antd";
import { Modal } from "@/components/ui/Modal";
import { ArrowRightOutlined, CheckCircleOutlined, ClockCircleOutlined, EditOutlined, PlusOutlined, ReloadOutlined, RobotOutlined, SettingOutlined, UserOutlined, CalendarOutlined } from "@ant-design/icons";
import { studentsApi, type StudentInput, type StudentProfile } from "@/features/students/api/studentsApi";
import { dashboardApi } from "@/features/dashboard/api/dashboardApi";
import { useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { PageHeader } from "@/components/ui/PageHeader";
import { LoadingState } from "@/components/ui/LoadingState";
import { StatCard } from "@/components/common/StatCard";
import { EmptyState } from "@/components/common/EmptyState";
import { SubjectProgress } from "@/components/ui/SubjectProgress";
import { SubjectMark } from "@/components/ui/SubjectBadge";
import { formatInTimezone, formatDateKey } from "@/features/students/utils/week";

export default function ParentDashboardPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<string>();
  const [editing, setEditing] = useState<StudentProfile | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [accountFor, setAccountFor] = useState<StudentProfile | null>(null);
  const [studentForm] = Form.useForm<StudentInput>();
  const [accountForm] = Form.useForm<{ email:string; password:string }>();
  const students = useQuery({ queryKey:["students"], queryFn:studentsApi.list });
  const dashboard = useQuery({ queryKey:["parent-dashboard"], queryFn:dashboardApi.parent });
  const account = useQuery({ queryKey:["student-account",accountFor?.id], queryFn:() => studentsApi.account(accountFor!.id), enabled:!!accountFor?.has_login });
  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey:["students"] }),queryClient.invalidateQueries({ queryKey:["parent-dashboard"] })]);
  const saveStudent = useMutation({
    mutationFn:(values:StudentInput) => editing ? studentsApi.update(editing.id,values) : studentsApi.create(values),
    onSuccess:async result => { await refresh(); setActiveId(result.id); setFormOpen(false); studentForm.resetFields(); message.success("Đã lưu hồ sơ học sinh"); },
    onError:error => {
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      message.error(detail === "grade_change_requires_clearing_subjects" ? "Trước khi đổi lớp, hãy lưu trữ kế hoạch cũ, xóa mục tiêu và các môn đã chọn. Kết quả học được giữ lại." : detail === "grade_has_active_tasks" ? "Hãy hoàn thành phiên đang học và lưu trữ kế hoạch cũ trước khi đổi lớp." : "Không lưu được hồ sơ. Vui lòng thử lại.");
    },
  });
  const provision = useMutation({
    mutationFn:(values:{ email:string; password:string }) => accountFor!.has_login ? studentsApi.resetPassword(accountFor!.id,values.password) : studentsApi.provisionAccount(accountFor!.id,values),
    onSuccess:async () => { const reset = accountFor?.has_login; await refresh(); setAccountFor(null); accountForm.resetFields(); message.success(reset ? "Đã đặt lại mật khẩu cho học sinh" : "Đã cấp tài khoản cho học sinh"); },
    onError:() => message.error(accountFor?.has_login ? "Không đặt lại được mật khẩu. Vui lòng thử lại." : "Không cấp được tài khoản. Email có thể đã được sử dụng."),
  });
  const archive = useMutation({ mutationFn:studentsApi.archive, onSuccess:async () => { await refresh(); message.success("Đã lưu trữ hồ sơ"); }, onError:() => message.error("Không lưu trữ được hồ sơ") });
  const openEditor = (profile?:StudentProfile) => { setEditing(profile ?? null); studentForm.resetFields(); studentForm.setFieldsValue(profile ? { full_name:profile.full_name,grade:profile.grade ?? 6,timezone:profile.timezone,school_name:profile.school_name } : { full_name:"",grade:6,timezone:"Asia/Ho_Chi_Minh",school_name:"" }); setFormOpen(true); };
  const openAccount = (profile:StudentProfile) => { accountForm.resetFields(); setAccountFor(profile); };
  const profiles = students.data ?? [];
  const active = profiles.find(profile => profile.id === activeId) ?? profiles[0];
  const summary = dashboard.data?.students.find(item => item.student.id === active?.id);
  const due = summary?.subjects.reduce((n,s) => n+s.review_due_topics,0) ?? 0;
  const nextTask = summary?.upcoming_tasks[0];
  const recommendation = summary?.review_due_topics.length ? `Ưu tiên ôn ${summary.review_due_topics[0].subject_name}: ${summary.review_due_topics[0].title}, vì chủ đề này đã đến hạn.` : summary?.week.pending_tasks ? `Còn ${summary.week.pending_tasks} phiên chưa bắt đầu tuần này. Cùng con xem lại lịch và thời gian học phù hợp.` : nextTask ? "Kế hoạch sắp tới đã có phiên học. Khuyến khích con học đều và nghỉ giữa các phiên." : "Bắt đầu bằng việc chọn môn, nhập giờ rảnh và tạo một kế hoạch vừa sức cho tuần tới.";
  return <div className="page-stack">
    <PageHeader eyebrow="ĐỒNG HÀNH CÙNG CON MỖI NGÀY" title="Tổng quan học tập" description="Hiểu nhịp học của con, lên kế hoạch phù hợp và theo dõi từng bước tiến."
      action={<Button type="primary" icon={<PlusOutlined />} onClick={() => openEditor()}>Thêm học sinh</Button>} />
    {students.isLoading ? <LoadingState /> : students.isError ? <Alert type="error" showIcon title="Không tải được danh sách học sinh" action={<Button onClick={() => void students.refetch()}>Thử lại</Button>} /> : !active ? <Card><EmptyState icon={<UserOutlined />} title="Cùng con bắt đầu hành trình học tập" description="Thêm hồ sơ học sinh, chọn môn và giờ rảnh. Sau đó cấp tài khoản riêng để con xem lịch và ghi kết quả học." action={<Button type="primary" icon={<PlusOutlined />} onClick={() => openEditor()}>Tạo hồ sơ đầu tiên</Button>} /></Card> : <>
      {profiles.length > 1 && <div className="child-selector" aria-label="Chọn học sinh">{profiles.map(profile => <button key={profile.id} className={`child-option ${profile.id === active.id ? "is-selected" : ""}`} onClick={() => setActiveId(profile.id)}><Avatar size={30} className="profile-avatar">{profile.full_name.trim().split(/\s+/).at(-1)?.[0]}</Avatar><span>{profile.full_name}<small>Lớp {profile.grade}</small></span></button>)}</div>}
      <Card><div className="child-card-header"><Avatar size={54} className="profile-avatar">{active.full_name.trim().split(/\s+/).at(-1)?.[0]}</Avatar><div><h2>{active.full_name}</h2><div className="inline-meta"><span>Lớp {active.grade ?? "chưa thiết lập"}</span>{active.school_name && <span>{active.school_name}</span>}<Tag color={active.has_login ? "success" : "default"}>{active.has_login ? "Đã có tài khoản" : "Chưa có tài khoản"}</Tag></div></div>
        <div className="child-card-actions"><Button type="primary" icon={<SettingOutlined />} onClick={() => navigate(`/parent/students/${active.id}/setup`)}>Thiết lập kế hoạch</Button><Button icon={<EditOutlined />} onClick={() => openEditor(active)}>Sửa</Button></div>
      </div><div className="child-card-controls"><span className="muted" style={{ fontSize:12 }}>{active.has_login ? "Con có thể đăng nhập bằng email và mật khẩu được cấp." : "Cấp tài khoản để con bắt đầu sử dụng không gian học sinh."}</span><div className="inline-meta"><Button size="small" onClick={() => openAccount(active)}>{active.has_login ? "Đặt lại mật khẩu" : "Cấp tài khoản"}</Button><Popconfirm title="Lưu trữ hồ sơ này?" description="Học sinh sẽ không đăng nhập được sau khi lưu trữ." okText="Lưu trữ" cancelText="Giữ hồ sơ" onConfirm={() => archive.mutate(active.id)}><Button type="text" size="small" danger loading={archive.isPending}>Lưu trữ</Button></Popconfirm></div></div></Card>
      {dashboard.isLoading ? <LoadingState compact /> : dashboard.isError || !summary ? <Alert type="warning" showIcon title="Không tải được số liệu học tập" action={<Button onClick={() => void dashboard.refetch()}>Thử lại</Button>} /> : <>
        <div className="stats-grid"><StatCard title="Hoàn thành tuần này" value={summary.week.completed_tasks} suffix={`/ ${summary.week.total_tasks} phiên`} icon={<CheckCircleOutlined />} subtitle={`${summary.week.completion_rate}% kế hoạch tuần`} /><StatCard title="Thời gian phiên hoàn thành" value={summary.week.actual_minutes} suffix="phút" icon={<ClockCircleOutlined />} tone="blue" subtitle={`Kế hoạch ${summary.week.planned_minutes} phút`} /><StatCard title="Phiên chưa bắt đầu" value={summary.week.pending_tasks} suffix="phiên" icon={<CalendarOutlined />} tone="peach" subtitle="Trong tuần hiện tại" /><StatCard title="Đến hạn ôn tập" value={due} suffix="chủ đề" icon={<ReloadOutlined />} tone="lavender" subtitle="Theo kết quả ghi nhớ của con" /></div>
        <div className="two-column-grid"><div className="page-stack"><Card title="Những phiên học sắp tới" extra={<span className="muted" style={{ fontSize:11 }}>Trong 14 ngày</span>}>{summary.upcoming_tasks.length ? summary.upcoming_tasks.slice(0,5).map(task => <div className="review-row" key={task.id}><SubjectMark name={task.subject_name ?? "Học tập"} /><div style={{ flex:1 }}><strong>{task.learning_unit_title ?? task.topic_title ?? task.title}</strong><p>{task.subject_name} · {formatInTimezone(task.scheduled_start,summary.timezone,{ weekday:"short",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23" })} · {task.estimated_minutes} phút</p></div></div>) : <EmptyState compact icon={<CalendarOutlined />} title="Chưa có phiên học sắp tới" description="Tạo kế hoạch cho tuần tới trong phần thiết lập của con." action={<Button onClick={() => navigate(`/parent/students/${active.id}/setup`)}>Thiết lập lịch học</Button>} />}</Card>
          <Card title={<div style={{ display: "flex", alignItems: "center", gap: 8 }}><RobotOutlined style={{ color: "#7209b7" }} /><span>Gợi ý hệ thống</span></div>}>
            <Alert title="Gợi ý điều chỉnh nhịp học" description={recommendation} type={summary.review_due_topics.length ? "warning" : "info"} showIcon style={{ borderRadius: 8, marginBottom: summary.week.completion_rate ? 12 : 0 }} />
            {summary.week.completion_rate > 0 && <Alert title="Điểm sáng tuần này" description={`Con đã hoàn thành ${summary.week.completed_tasks}/${summary.week.total_tasks} phiên học (${summary.week.completion_rate}% kế hoạch tuần). Thời gian phiên hoàn thành đạt ${summary.week.actual_minutes} phút.`} type="success" showIcon style={{ borderRadius: 8 }} />}
          </Card></div>
          <Card title="Tiến độ theo môn" extra={<Button type="link" size="small" onClick={() => navigate(`/parent/monitor?student=${active.id}`)}>Xem báo cáo <ArrowRightOutlined /></Button>}><SubjectProgress subjects={summary.subjects} /></Card>
        </div>
        <div className="week-summary"><strong>Tuần {formatDateKey(summary.week_start,{day:"2-digit",month:"2-digit"})} – {formatDateKey(summary.week_end,{day:"2-digit",month:"2-digit"})}</strong><span>Tiến độ môn phản ánh mức độ nắm vững; tỷ lệ hoàn thành phản ánh số phiên đã học.</span></div>
      </>}
    </>}
    <Modal title={editing ? "Sửa hồ sơ học sinh" : "Thêm học sinh"} open={formOpen} onCancel={() => { if (!saveStudent.isPending) setFormOpen(false); }} onOk={() => studentForm.submit()} confirmLoading={saveStudent.isPending} forceRender>
      <p className="panel-intro">Hồ sơ giúp hệ thống chọn chương trình và giờ học phù hợp với con.</p><Form name="student-profile-editor" form={studentForm} layout="vertical" onFinish={values => saveStudent.mutate(values)}>
        <Form.Item name="full_name" label="Họ tên" rules={[{required:true,whitespace:true,message:"Nhập họ tên"}]}><Input maxLength={255} placeholder="Họ và tên học sinh" /></Form.Item>
        <div className="equal-columns"><Form.Item name="grade" label="Lớp" rules={[{required:true,message:"Chọn lớp"}]}><Select options={[6,7,8,9].map(grade => ({value:grade,label:`Lớp ${grade}`}))} /></Form.Item><Form.Item name="timezone" label="Múi giờ" rules={[{required:true}]}><Select options={[{value:"Asia/Ho_Chi_Minh",label:"Việt Nam (UTC+7)"}]} /></Form.Item></div>
        <Form.Item name="school_name" label="Trường học"><Input maxLength={255} placeholder="Không bắt buộc" /></Form.Item>
      </Form>
    </Modal>
    <Modal title={`${accountFor?.has_login ? "Đặt lại mật khẩu" : "Cấp tài khoản"} cho ${accountFor?.full_name ?? "học sinh"}`} open={!!accountFor} onCancel={() => { if (!provision.isPending) setAccountFor(null); }} onOk={() => accountForm.submit()} confirmLoading={provision.isPending} okButtonProps={{disabled:!!accountFor?.has_login && !account.data}} forceRender>
      {accountFor?.has_login && <><p className="panel-intro">Email đăng nhập được giữ nguyên. Hãy gửi mật khẩu mới cho con để sử dụng lần đăng nhập tiếp theo.</p>{account.isLoading ? <LoadingState compact /> : account.isError ? <Alert type="error" title="Không tải được email đăng nhập" action={<Button onClick={() => void account.refetch()}>Thử lại</Button>} /> : <div className="soft-panel" style={{marginBottom:20,fontSize:13}}>Email đăng nhập: <strong>{account.data?.email}</strong></div>}</>}
      <Form name="student-account-editor" form={accountForm} layout="vertical" onFinish={values => provision.mutate(values)}>
        {!accountFor?.has_login && <Form.Item name="email" label="Email đăng nhập" rules={[{required:true,type:"email",message:"Nhập email hợp lệ"}]}><Input autoComplete="off" placeholder="Email dành cho tài khoản học sinh" /></Form.Item>}
        <Form.Item name="password" label={accountFor?.has_login ? "Mật khẩu mới" : "Mật khẩu"} rules={[{required:true,min:8,message:"Tối thiểu 8 ký tự"}]}><Input.Password autoComplete="new-password" placeholder="Tối thiểu 8 ký tự" /></Form.Item>
      </Form>
    </Modal>
  </div>;
}
