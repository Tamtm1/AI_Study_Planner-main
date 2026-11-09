import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Collapse, Input, Progress, Segmented, Tag } from "antd";
import { SearchOutlined, ReadOutlined, CheckCircleOutlined, ReloadOutlined, BookOutlined } from "@ant-design/icons";
import { studentsApi } from "@/features/students/api/studentsApi";
import { progressApi } from "@/features/student/api/progressApi";
import { PageHeader } from "@/components/ui/PageHeader";
import { LoadingState } from "@/components/ui/LoadingState";
import { SubjectMark } from "@/components/ui/SubjectBadge";
import { EmptyState } from "@/components/common/EmptyState";
import { StatCard } from "@/components/common/StatCard";
import { formatDateKey } from "@/features/students/utils/week";
import { learningApi } from "@/features/learning/api/learningApi";

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").toLowerCase();
export default function CurriculumPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const student = useQuery({ queryKey: ["student", "me"], queryFn: studentsApi.me });
  const id = student.data?.id;
  const learningStatus = useQuery({ queryKey: ["learning-status"], queryFn: learningApi.status, staleTime: 60_000, retry: false });
  const subjects = useQuery({ queryKey: ["progress", id, "subjects"], queryFn: () => progressApi.subjects(id!), enabled: !!id });
  const topics = useQuery({ queryKey: ["progress", id, "topics"], queryFn: () => progressApi.topics(id!), enabled: !!id });
  const catalog = useQuery({ queryKey: ["learning-catalog", id], queryFn: () => learningApi.catalog(id!), enabled: !!id && learningStatus.data?.enabled === true, retry: false });
  if (student.isLoading || subjects.isLoading || topics.isLoading) return <LoadingState />;
  if (student.isError || !student.data) return <Alert type="error" showIcon title="Không tải được hồ sơ học sinh" action={<Button onClick={() => void student.refetch()}>Thử lại</Button>} />;
  if (subjects.isError || topics.isError) return <Alert type="error" showIcon title="Không tải được chương trình và tiến độ" action={<Button onClick={() => { void subjects.refetch(); void topics.refetch(); }}>Thử lại</Button>} />;
  const selected = subjects.data ?? [], all = topics.data ?? [];
  const matching = all.filter(topic => (!search || normalize(`${topic.title} ${topic.subject_name} ${topic.learning_objective}`).includes(normalize(search))) && (filter === "all" || filter === "unlearned" && topic.mastery == null || filter === "review" && topic.review_due));
  const visible = selected.filter(subject => !search && filter === "all" || matching.some(topic => topic.subject_id === subject.subject_id));
  return <div className="page-stack">
    <PageHeader eyebrow="HIỂU MÌNH ĐANG HỌC GÌ" title="Chương trình học" description={`Lớp ${student.data.grade ?? "chưa thiết lập"} · Các chủ đề đúng môn và nhánh đã chọn, cùng mức độ nắm vững của bạn.`} />
    <p className="panel-intro">Mức nắm vững của bài tương tác dựa trên bài làm và lần ôn lại. Dữ liệu từ phiên cũ là tự báo cáo; đây là ước lượng hỗ trợ học tập, không thay thế đánh giá của giáo viên.</p>
    {learningStatus.isLoading ? <LoadingState compact /> : learningStatus.isError ? <Alert showIcon type="warning" title="Chưa tải được trạng thái nội dung học" action={<Button onClick={() => void learningStatus.refetch()}>Thử lại</Button>} /> : !learningStatus.data?.enabled ? <div className="learning-catalog-summary"><ReadOutlined /><div><strong>Bài học tương tác đang tắt</strong><p>Chương trình và tiến độ vẫn được xem bình thường. Study Player sẽ xuất hiện khi Learning Engine được bật trong cấu hình local.</p></div></div> : catalog.isLoading ? <LoadingState compact /> : catalog.isError ? <Alert showIcon type="warning" title="Chưa tải được trạng thái nội dung học" action={<Button onClick={() => void catalog.refetch()}>Thử lại</Button>} /> : <div className="learning-catalog-summary"><ReadOutlined /><div><strong>{catalog.data?.units.filter(unit => unit.status === "published").length ?? 0} bài đã phát hành · {catalog.data?.units.filter(unit => unit.status === "preview").length ?? 0} bản xem trước</strong><p>Danh mục chủ đề là khung chương trình. Các bài đã phát hành được chủ dự án duyệt; chưa có xác nhận độc lập của chuyên gia bộ môn. Bản xem trước chưa phát hành; chủ đề chưa có bài sẽ không được tự động xếp như bài hoàn chỉnh.</p></div></div>}
    <div className="stats-grid">
      <StatCard title="Môn đã chọn" value={selected.length} suffix="môn" icon={<BookOutlined />} />
      <StatCard title="Chủ đề trong chương trình" value={all.length} icon={<ReadOutlined />} tone="blue" />
      <StatCard title="Chủ đề đã học" value={all.filter(topic => topic.sessions_count > 0).length} icon={<CheckCircleOutlined />} tone="peach" />
      <StatCard title="Đến hạn ôn" value={all.filter(topic => topic.review_due).length} icon={<ReloadOutlined />} tone="lavender" />
    </div>
    <div className="task-filter-bar"><Input value={search} onChange={event => setSearch(event.target.value)} allowClear prefix={<SearchOutlined />} placeholder="Tìm môn hoặc chủ đề..." aria-label="Tìm chủ đề" style={{ width: 280, maxWidth: "100%" }} />
      <Segmented aria-label="Lọc chủ đề" value={filter} onChange={setFilter} options={[{ label: "Tất cả", value:"all" }, { label: "Chưa học", value:"unlearned" }, { label: "Đến hạn ôn", value:"review" }]} />
    </div>
    {!selected.length ? <Card><EmptyState title="Chưa có môn học" description="Phụ huynh chọn môn trong phần thiết lập để bạn xem chương trình và kế hoạch." /></Card> : !visible.length ? <Card><EmptyState title="Không có chủ đề phù hợp" description="Thử thay đổi từ khóa hoặc bộ lọc để xem các chủ đề khác." action={<Button onClick={() => { setSearch(""); setFilter("all"); }}>Xóa bộ lọc</Button>} /></Card> : <Collapse className="curriculum-collapse" expandIconPlacement="end" items={visible.map(subject => ({
      key: subject.subject_id,
      label: <div className="curriculum-subject-label"><SubjectMark name={subject.subject_name} /><div><strong>{subject.subject_name}</strong><p>{subject.studied_topics}/{subject.total_topics} chủ đề đã học{subject.review_due_topics > 0 && ` · ${subject.review_due_topics} đến hạn ôn`}</p></div><Progress size="small" percent={Math.round(subject.average_mastery ?? 0)} showInfo={false} /></div>,
      children: matching.filter(topic => topic.subject_id === subject.subject_id).length ? matching.filter(topic => topic.subject_id === subject.subject_id).map(topic => <article className="curriculum-topic" key={topic.topic_id}>
        <span className="curriculum-topic-number">{String(topic.order_index).padStart(2,"0")}</span><div className="curriculum-topic-copy"><h3>{topic.title}</h3><p>{topic.learning_objective}</p><div className="inline-meta">{topic.review_due && <Tag color="gold">Đến hạn ôn</Tag>}<span>{topic.sessions_count ? `${topic.sessions_count} lần học` : "Chưa có phiên hoàn thành"}</span>{topic.next_review_at && <span>Ôn tiếp: {formatDateKey(topic.next_review_at.slice(0,10), { day:"numeric",month:"numeric",year:"numeric" })}</span>}</div>{catalog.data && <div className="curriculum-learning-units">{catalog.data.units.some(unit => unit.topic_id === topic.topic_id) ? catalog.data.units.filter(unit => unit.topic_id === topic.topic_id).map(unit => <details key={unit.id}><summary><Tag color={unit.status === "published" ? "success" : "gold"}>{unit.status === "published" ? "Đã phát hành" : "Bản xem trước"}</Tag>{unit.title} <span className="muted">· {unit.estimated_minutes} phút</span></summary><p>{unit.locked ? `Cần hoàn thành và có kết quả đạt ở: ${(unit.missing_prerequisites ?? []).map(p => p.title).join("; ")}. Bài chờ đánh giá tự luận chưa mở khóa bài tiếp theo.` : "Đã đủ điều kiện tiên quyết để planner xem xét xếp bài."}</p><ul>{unit.objectives.map(objective => <li key={objective.key}>{objective.text}</li>)}</ul><p>{unit.status === "preview" ? "Chưa phát hành. " : ""}Mở bài từ phiên được xếp trong kế hoạch.</p></details>) : <Tag>Chưa có bài học tương tác</Tag>}</div>}</div>
        <div className="curriculum-topic-progress">{topic.mastery == null ? <span className="muted" style={{ fontSize:12 }}>Chưa có đánh giá</span> : <><Progress size="small" percent={Math.round(topic.mastery)} showInfo={false} /><small className="muted">Ước lượng {Math.round(topic.mastery)}% · {topic.algorithm_version === "evidence-v2" ? topic.mastery_status === "confirmed" ? "Đã xác nhận qua ôn" : topic.mastery_status === "needs_review" ? "Cần người hướng dẫn xem xét" : "Tạm thời từ bài làm" : "Tự báo cáo phiên cũ"}</small></>}</div>
      </article>) : <EmptyState compact description="Môn này chưa có chủ đề được hỗ trợ." />
    }))} />}
  </div>;
}
