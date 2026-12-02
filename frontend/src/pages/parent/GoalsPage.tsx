import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Select, Tabs } from "antd";
import { useNavigate } from "react-router-dom";
import { studentsApi } from "@/features/students/api/studentsApi";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { GoalsPanel } from "@/features/students/components/GoalsPanel";
import { SubjectsPanel } from "@/features/students/components/SubjectsPanel";

export default function GoalsPage() {
  const navigate = useNavigate();
  const [params,setParams] = useSearchParams();
  const students = useQuery({queryKey:["students"],queryFn:studentsApi.list});
  const active = students.data?.find(student => student.id === params.get("student")) ?? students.data?.[0];
  const activeTab = params.get("tab") === "goals" ? "goals" : "subjects";
  const setActiveTab = (tab: string) => {
    const next = new URLSearchParams(params);
    next.set("tab", tab);
    setParams(next, { replace: true });
  };
  return <div className="page-stack">
    <PageHeader eyebrow="MÔN HỌC VÀ MỤC TIÊU" title="Mục tiêu rèn luyện" description="Chọn môn con cần tập trung, cập nhật mức độ hiện tại và đặt mục tiêu học tập phù hợp."
      action={<Select aria-label="Chọn học sinh" style={{minWidth:220,maxWidth:"100%"}} placeholder="Chọn học sinh" loading={students.isLoading} value={active?.id} onChange={id => {
        const next = new URLSearchParams(params);
        next.set("student", id);
        setParams(next, { replace: true });
      }} options={(students.data ?? []).map(student => ({value:student.id,label:student.full_name}))} />} />
    {students.isLoading ? <LoadingState /> : students.isError ? <Alert type="error" showIcon title="Không tải được danh sách học sinh" action={<Button onClick={() => void students.refetch()}>Thử lại</Button>} /> : active ? (
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        {
          key: "subjects",
          label: "Môn học",
          children: active.grade != null
            ? <SubjectsPanel key={`subjects-${active.id}`} studentId={active.id} grade={active.grade} />
            : <Alert
              type="info"
              showIcon
              title="Cần bổ sung khối lớp"
              description="Cập nhật khối lớp của học sinh để chọn môn và chương trình học phù hợp."
              action={<Button onClick={() => navigate("/parent/dashboard")}>Cập nhật hồ sơ</Button>}
            />,
        },
        { key: "goals", label: "Mục tiêu", children: <GoalsPanel key={`goals-${active.id}`} studentId={active.id} /> },
      ]} />
    ) : <Card><EmptyState title="Thêm hồ sơ học sinh trước" description="Mỗi học sinh có môn học, mục tiêu và kế hoạch riêng." action={<Button type="primary" onClick={() => navigate("/parent/dashboard")}>Về hồ sơ học sinh</Button>} /></Card>}
  </div>;
}
