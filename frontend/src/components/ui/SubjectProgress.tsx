import { Progress } from "antd";
import type { SubjectProgress as SubjectProgressData } from "@/features/student/api/progressApi";
import { SubjectMark } from "./SubjectBadge";
import { EmptyState } from "@/components/common/EmptyState";

export function SubjectProgress({ subjects }: { subjects: SubjectProgressData[] }) {
  if (!subjects.length) return <EmptyState compact description="Chưa có môn học được chọn. Phụ huynh có thể thêm môn trong phần thiết lập." />;
  return <div className="subject-progress-list"><p className="muted" style={{ fontSize: 12 }}>Đây là ước lượng hỗ trợ học tập. Bài tương tác dùng kết quả bài làm và ôn lại; phiên cũ dùng tự đánh giá. Xem từng chủ đề hoặc báo cáo bằng chứng để hiểu nguồn dữ liệu.</p>{subjects.map(subject => <div key={subject.subject_id}>
    <div className="subject-progress-heading"><div className="subject-progress-name"><SubjectMark name={subject.subject_name} small /><span>{subject.subject_name}</span></div><span className="subject-progress-number">{subject.average_mastery == null ? "Chưa học" : `${Math.round(subject.average_mastery)}%`}</span></div>
    <Progress percent={Math.round(subject.average_mastery ?? 0)} showInfo={false} size="small" />
    <div className="subject-progress-detail"><span>Đã học {subject.studied_topics}/{subject.total_topics} chủ đề</span><span>{subject.review_due_topics ? `${subject.review_due_topics} đến hạn ôn` : "Mức độ nắm vững"}</span></div>
  </div>)}</div>;
}
