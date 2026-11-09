import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Form, Input, InputNumber, Popconfirm, Select } from "antd";
import { Modal } from "@/components/ui/Modal";
import { CalendarOutlined, CheckOutlined, ClockCircleOutlined, CloseOutlined, DeleteOutlined, EditOutlined, FlagOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { plannerInputsApi, type Goal, type GoalInput } from "../api/plannerInputsApi";
import { EmptyState } from "@/components/common/EmptyState";
import { PriorityBadge } from "@/components/common/PriorityBadge";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingState } from "@/components/ui/LoadingState";
import { SubjectBadge } from "@/components/ui/SubjectBadge";
import { formatDateKey } from "../utils/week";

const priorities = { low:"Thấp",medium:"Vừa",high:"Cao",critical:"Rất cao" };
export function GoalsPanel({ studentId }: { studentId:string }) {
  const { message } = App.useApp();
  const client = useQueryClient();
  const [form] = Form.useForm<GoalInput>();
  const [editing,setEditing] = useState<Goal | null>(null);
  const [open,setOpen] = useState(false);
  const goals = useQuery({queryKey:["goals",studentId],queryFn:() => plannerInputsApi.goals(studentId)});
  const subjects = useQuery({queryKey:["student-subjects",studentId],queryFn:() => plannerInputsApi.selections(studentId)});
  const refresh = () => Promise.all([client.invalidateQueries({queryKey:["goals",studentId]}),client.invalidateQueries({queryKey:["slot-preview",studentId]}),client.invalidateQueries({queryKey:["parent-dashboard"]})]);
  const save = useMutation({mutationFn:(value:GoalInput) => editing ? plannerInputsApi.updateGoal(studentId,editing.id,value) : plannerInputsApi.addGoal(studentId,value),onSuccess:async () => {await refresh();setOpen(false);message.success("Đã lưu mục tiêu");},onError:() => message.error("Không lưu được mục tiêu. Hãy kiểm tra môn học đã chọn.")});
  const remove = useMutation({mutationFn:(id:string) => plannerInputsApi.deleteGoal(studentId,id),onSuccess:async () => {await refresh();message.success("Đã xóa mục tiêu");},onError:() => message.error("Không xóa được mục tiêu")});
  const changeStatus = useMutation({
    mutationFn:({ id,status }:{ id:string;status:Goal["status"] }) => plannerInputsApi.goalStatus(studentId,id,status),
    onSuccess:async (_,value) => {await refresh();message.success(value.status === "completed" ? "Đã ghi nhận mục tiêu hoàn thành" : value.status === "cancelled" ? "Đã dừng mục tiêu" : "Đã mở lại mục tiêu");},
    onError:() => message.error("Không đổi được trạng thái. Nếu mở lại, hãy kiểm tra môn liên quan còn được chọn."),
  });
  const start = (goal?:Goal) => {setEditing(goal ?? null);form.resetFields();form.setFieldsValue(goal ? {title:goal.title,description:goal.description ?? "",subject_id:goal.subject_id,priority:goal.priority,target_date:goal.target_date,weekly_hours_target:goal.weekly_hours_target} : {title:"",description:"",subject_id:null,priority:"medium",target_date:null,weekly_hours_target:5});setOpen(true);};
  return <div className="page-stack"><div className="week-summary"><div><strong>Mục tiêu học tập</strong><p className="muted" style={{margin:"4px 0 0",fontSize:12}}>Đặt điều con muốn đạt được và thời gian mong muốn mỗi tuần.</p></div><Button type="primary" icon={<PlusOutlined />} onClick={() => start()}>Thêm mục tiêu</Button></div>
    <div className="soft-panel"><p className="muted" style={{fontSize:12,margin:0}}>Chỉ mục tiêu đang diễn ra được dùng khi tạo hoặc tái tạo kế hoạch. Mục tiêu chung là tổng giờ của tuần; mục tiêu từng môn nằm trong tổng này. Nếu chưa đặt mục tiêu chung, hệ thống dùng ít nhất 5 giờ/tuần. Hoàn thành hoặc dừng mục tiêu vẫn giữ lịch và kết quả học đã có.</p></div>
    {goals.isLoading ? <LoadingState /> : goals.isError ? <Alert type="error" showIcon title="Không tải được mục tiêu" action={<Button onClick={() => void goals.refetch()}>Thử lại</Button>} /> : !goals.data?.length ? <Card><EmptyState icon={<FlagOutlined />} title="Chưa có mục tiêu học tập" description="Đặt một mục tiêu cụ thể, vừa sức để hệ thống phân bổ thời gian phù hợp. Chưa đặt mục tiêu vẫn có thể tạo kế hoạch với mức mặc định." /></Card> : <div className="goal-grid">{goals.data.map(goal => {
      const subject = subjects.data?.find(item => item.subject_id === goal.subject_id)?.name;
      return <article className="goal-card" key={goal.id}><div className="inline-meta">{subject ? <SubjectBadge name={subject} /> : <span className="method-tag"><FlagOutlined /> Mục tiêu chung</span>}<PriorityBadge priority={goal.priority} /><StatusBadge status={goal.status} /></div><h2>{goal.title}</h2>{goal.description && <p className="goal-card-description">{goal.description}</p>}<div className="goal-card-meta"><span><ClockCircleOutlined /> {goal.weekly_hours_target} giờ/tuần</span><span><CalendarOutlined /> {goal.target_date ? formatDateKey(goal.target_date,{day:"numeric",month:"numeric",year:"numeric"}) : "Chưa đặt hạn"}</span></div><div className="goal-card-controls">
        {goal.status === "active" ? <>
          <Popconfirm title="Ghi nhận mục tiêu đã hoàn thành?" description="Mục tiêu sẽ được giữ để xem lại và ngừng áp dụng khi tạo kế hoạch mới." okText="Hoàn thành" cancelText="Quay lại" onConfirm={() => changeStatus.mutateAsync({id:goal.id,status:"completed"})}>
            <Button size="small" icon={<CheckOutlined aria-hidden />} disabled={changeStatus.isPending}>Hoàn thành mục tiêu</Button>
          </Popconfirm>
          <Popconfirm title="Dừng mục tiêu này?" description="Kế hoạch đã tạo và kết quả học vẫn được giữ." okText="Dừng mục tiêu" cancelText="Tiếp tục mục tiêu" onConfirm={() => changeStatus.mutateAsync({id:goal.id,status:"cancelled"})}>
            <Button type="text" size="small" icon={<CloseOutlined aria-hidden />} disabled={changeStatus.isPending}>Dừng mục tiêu</Button>
          </Popconfirm>
        </> : <Popconfirm title="Mở lại mục tiêu này?" description="Mục tiêu sẽ được áp dụng khi tạo hoặc tái tạo kế hoạch tiếp theo." okText="Mở lại" cancelText="Quay lại" onConfirm={() => changeStatus.mutateAsync({id:goal.id,status:"active"})}>
          <Button size="small" icon={<ReloadOutlined aria-hidden />} disabled={changeStatus.isPending}>Mở lại mục tiêu</Button>
        </Popconfirm>}
        <Button size="small" icon={<EditOutlined />} disabled={changeStatus.isPending} onClick={() => start(goal)}>Sửa</Button><Popconfirm title="Xóa mục tiêu này?" okText="Xóa" cancelText="Giữ lại" onConfirm={() => remove.mutate(goal.id)}><Button type="text" size="small" danger disabled={remove.isPending || changeStatus.isPending} icon={<DeleteOutlined />}>Xóa</Button></Popconfirm></div></article>;
    })}</div>}
    <Modal title={editing ? "Sửa mục tiêu" : "Tạo mục tiêu"} open={open} onCancel={() => { if(!save.isPending) setOpen(false); }} onOk={() => form.submit()} confirmLoading={save.isPending} forceRender>
      <Form name={`goal-editor-${studentId}`} form={form} layout="vertical" onFinish={value => save.mutate(value)}>
        <Form.Item name="title" label="Tên mục tiêu" rules={[{required:true,whitespace:true,message:"Nhập tên mục tiêu"}]}><Input maxLength={255} placeholder="Ví dụ: Nắm vững các phép tính với phân số" /></Form.Item><Form.Item name="description" label="Mô tả"><Input.TextArea rows={3} maxLength={1000} placeholder="Con sẽ làm gì để đạt mục tiêu?" /></Form.Item><Form.Item name="subject_id" label="Môn liên quan" extra="Để trống cho mục tiêu tổng thời gian học của tuần."><Select allowClear loading={subjects.isLoading} placeholder="Mục tiêu chung" options={(subjects.data ?? []).map(subject => ({value:subject.subject_id,label:subject.name}))} /></Form.Item>
        <div className="equal-columns"><Form.Item name="priority" label="Ưu tiên" rules={[{required:true}]}><Select options={Object.entries(priorities).map(([value,label]) => ({value,label}))} /></Form.Item><Form.Item name="weekly_hours_target" label="Giờ mỗi tuần" rules={[{required:true}]}><InputNumber min={1} max={40} precision={0} style={{width:"100%"}} /></Form.Item></div><Form.Item name="target_date" label="Hạn hoàn thành"><Input type="date" /></Form.Item>
      </Form>
    </Modal>
  </div>;
}
