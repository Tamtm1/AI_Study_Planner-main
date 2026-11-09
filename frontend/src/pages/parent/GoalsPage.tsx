import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Select } from "antd";
import { useNavigate } from "react-router-dom";
import { studentsApi } from "@/features/students/api/studentsApi";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { GoalsPanel } from "@/features/students/components/GoalsPanel";

export default function GoalsPage() {
  const navigate = useNavigate();
  const [params,setParams] = useSearchParams();
  const students = useQuery({queryKey:["students"],queryFn:studentsApi.list});
  const active = students.data?.find(student => student.id === params.get("student")) ?? students.data?.[0];
  return <div className="page-stack">
    <PageHeader eyebrow="ĐẶT MỘT ĐÍCH ĐẾN VỪA SỨC" title="Mục tiêu học tập" description="Giúp con có định hướng rõ ràng với mục tiêu chung và mục tiêu theo từng môn."
      action={<Select aria-label="Chọn học sinh" style={{minWidth:220,maxWidth:"100%"}} placeholder="Chọn học sinh" loading={students.isLoading} value={active?.id} onChange={id => setParams({student:id})} options={(students.data ?? []).map(student => ({value:student.id,label:student.full_name}))} />} />
    {students.isLoading ? <LoadingState /> : students.isError ? <Alert type="error" showIcon title="Không tải được danh sách học sinh" action={<Button onClick={() => void students.refetch()}>Thử lại</Button>} /> : active ? <GoalsPanel key={active.id} studentId={active.id} /> : <Card><EmptyState title="Thêm hồ sơ học sinh trước" description="Mỗi học sinh có môn học, mục tiêu và kế hoạch riêng." action={<Button type="primary" onClick={() => navigate("/parent/dashboard")}>Về hồ sơ học sinh</Button>} /></Card>}
  </div>;
}
