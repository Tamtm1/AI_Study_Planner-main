import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Collapse, Progress, Select, Tag } from "antd";
import { Modal } from "@/components/ui/Modal";
import { CheckCircleOutlined, ExperimentOutlined, ReadOutlined, TeamOutlined } from "@ant-design/icons";
import { learningApi, type LearningResult } from "../api/learningApi";
import { AttemptReviewDialog } from "./AttemptReviewDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { SubjectBadge } from "@/components/ui/SubjectBadge";
import { formatDateKey } from "@/features/students/utils/week";

function readableResponse(question: LearningResult["questions"][number]) {
  const value = question.response;
  const asText = (item: unknown) => String(item ?? "");
  const options = new Map((question.options ?? []).map(option => [option.id, option.text]));
  const left = new Map((question.left_items ?? question.items ?? question.options ?? []).map(option => [option.id, option.text]));
  const right = new Map((question.right_items ?? []).map(option => [option.id, option.text]));
  if (question.type === "matching" && value && typeof value === "object" && !Array.isArray(value)) {
    return Object.entries(value).map(([key, target]) => `${left.get(key) ?? key} → ${right.get(String(target)) ?? String(target)}`).join(" · ");
  }
  if (Array.isArray(value)) {
    const labels = value.map(item => options.get(String(item)) ?? asText(item));
    return labels.join(question.type === "ordering" ? " → " : ", ");
  }
  if (typeof value === "string" && options.has(value)) return options.get(value)!;
  if (value && typeof value === "object") return JSON.stringify(value);
  return asText(value) || "Chưa trả lời";
}

const resultLabel = (value: { mastery_status?: string; state: string; score: number | null; review_status?: string }) =>
  value.review_status === "pending" ? "Chờ đánh giá tự luận" : value.review_status === "revision_requested" ? "Đề nghị luyện lại" :
  value.mastery_status === "confirmed" ? "Đã xác nhận qua ôn" : value.state === "graded" ? value.score == null ? "Đã ghi nhận hoạt động" : "Ước lượng tạm thời" : value.state === "in_progress" ? "Đang học" : value.state === "abandoned" ? "Đã dừng" : "Đã nộp";

export function LearningEvidenceReport({ studentId, from, to }: { studentId: string; from: string; to: string }) {
  const report = useQuery({ queryKey: ["learning-report", studentId, from, to], queryFn: () => learningApi.report(studentId, from, to), retry: false });
  const [selectedAttempt, setSelectedAttempt] = useState<string | null>(null);
  const [reviewAttempt, setReviewAttempt] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const result = useQuery({ queryKey: ["learning-result", studentId, selectedAttempt], queryFn: () => learningApi.result(selectedAttempt!), enabled: !!selectedAttempt, retry: false });
  const data = report.data;
  const attempts = filter === "pending" ? data?.review_queue ?? data?.attempts.filter(a => a.review_status === "pending") ?? [] :
    (data?.attempts ?? []).filter(a => filter === "all" || a.review_status === filter);
  return <Card title={<span><ExperimentOutlined /> Bằng chứng học tập</span>} className="learning-report-card">
    <p className="panel-intro">Tham gia phiên, nộp bài và hiểu kiến thức là các kết quả khác nhau. Kết quả tự báo cáo của phiên cũ được giữ ở phần lịch học. Bài có tự luận bắt buộc cần phụ huynh đánh giá trước khi ghi mức nắm vững.</p>
    {report.isLoading ? <LoadingState compact /> : report.isError ? <Alert type="warning" showIcon title="Chưa tải được bằng chứng học tập" action={<Button onClick={() => void report.refetch()}>Thử lại</Button>} /> : data ? <>
      <div className="evidence-summary">
        <div><TeamOutlined /><span>Đã tham gia</span><strong>{data.summary.started_attempts}<small> lượt</small></strong></div>
        <div><CheckCircleOutlined /><span>Đã nộp bài</span><strong>{data.summary.submitted_attempts}<small> lượt</small></strong></div>
        <div><ExperimentOutlined /><span>Kết quả kiểm tra</span><strong>{data.summary.assessment_average == null ? "—" : Math.round(data.summary.assessment_average)}<small>{data.summary.assessment_average == null ? "Chưa đủ dữ liệu" : "/ 100"}</small></strong></div>
        <div><ReadOutlined /><span>Xác nhận qua ôn lại</span><strong>{data.summary.confirmed_topics}<small> chủ đề</small></strong></div>
      </div>
      <div className="evidence-explainer"><strong>{data.summary.provisional_topics} chủ đề có ước lượng tạm thời</strong><span>Cần ôn ở một thời điểm khác để kiểm tra mức nhớ lâu. Điểm hỗ trợ việc học, không thay thế điểm chính thức của trường. Điểm trung bình loại bài đang chờ đánh giá.</span></div>
      <div className="evidence-filter"><label htmlFor="evidence-filter">Bài làm</label><Select id="evidence-filter" value={filter} onChange={setFilter} options={[
        { value: "all", label: "Tất cả trong tuần" }, { value: "pending", label: "Chờ đánh giá · mọi tuần" }, { value: "completed", label: "Đã đánh giá trong tuần" }, { value: "revision_requested", label: "Đề nghị luyện lại trong tuần" },
      ]} /></div>
      {filter === "pending" && <p className="panel-intro">Hàng đợi mọi tuần, tối đa 100 bài cũ nhất. Sau khi đánh giá, các bài tiếp theo được đưa vào danh sách.</p>}
      {attempts.length ? <div className="evidence-attempts">{attempts.map(attempt => <article key={attempt.attempt_id}>
        <div><SubjectBadge name={attempt.subject_name ?? "Học tập"} /><h3>{attempt.title}</h3><p>{attempt.completed_at ? formatDateKey(attempt.completed_at.slice(0, 10), { day: "numeric", month: "numeric" }) : "Đang thực hiện"} · Lượt {attempt.attempt_number ?? 1} · {attempt.hint_count ?? 0} lần dùng gợi ý</p><p>Thời gian tương tác ước lượng: {Math.floor((attempt.active_seconds ?? 0) / 60)} phút{attempt.attempt_number && attempt.attempt_number > 1 ? " · Lượt luyện thêm, không ghi đè thời gian hoàn thành gốc" : ""}</p></div>
        <div><strong className="evidence-score">{attempt.score == null ? "—" : `${Math.round(attempt.score)}/100`}</strong><Tag color={attempt.review_status === "pending" ? "gold" : attempt.mastery_status === "confirmed" ? "success" : "default"}>{resultLabel(attempt)}</Tag>
          {attempt.review_status === "pending" && <><small>Phần tự chấm: {attempt.automatic_score ?? "—"}/100</small><Button type="primary" onClick={() => setReviewAttempt(attempt.attempt_id)}>Đánh giá tự luận</Button></>}
          {attempt.score_source === "parent-rubric-v1" && <small>Có đánh giá của phụ huynh / người hướng dẫn</small>}
          {attempt.state === "graded" && <Button type="link" size="small" onClick={() => setSelectedAttempt(attempt.attempt_id)}>Xem bài làm</Button>}
        </div>
      </article>)}</div> : <EmptyState compact icon={<ReadOutlined />} title="Chưa có bài làm phù hợp bộ lọc" description="Bài làm tương tác và bài cần đánh giá sẽ xuất hiện ở đây." />}
      {!!data.objectives?.length && <div className="evidence-objectives"><h3>Mức nắm vững hiện tại theo mục tiêu</h3><p className="panel-intro">Đây là trạng thái tích lũy hiện tại, không chỉ tuần đang chọn.</p>{data.objectives.map(objective => <div key={`${objective.unit_id ?? ""}:${objective.key}`}><span>{objective.text}</span>{objective.mastery == null ? <Tag>Chưa đủ bằng chứng</Tag> : <Progress percent={Math.round(objective.mastery)} />}</div>)}</div>}
      {data.analytics && <details className="learning-content-sources"><summary>Thống kê sử dụng và hỗ trợ học tập</summary><p>Trong khoảng ngày đã chọn: {data.analytics.starts} lượt bắt đầu · {data.analytics.submissions} lượt nộp · {data.analytics.abandoned} lượt dừng chủ động · {data.analytics.still_open} lượt còn mở · {data.analytics.review_completed} bài đã được phụ huynh đánh giá · {data.analytics.hints} lần dùng gợi ý · {data.analytics.content_errors} lỗi nội dung được ghi nhận.</p><p>Thời gian tương tác ước lượng (gồm luyện thêm): {Math.floor(data.analytics.interaction_seconds / 60)} phút. Lượt còn mở không tự được xem là bỏ học.</p><p>Trợ lý trong toàn bộ lịch sử: {data.analytics.tutor.success} phản hồi Gemini, {data.analytics.tutor.fallback} phản hồi dự phòng / {data.analytics.tutor.requests} yêu cầu. Độ trễ trung bình có ghi nhận: {data.analytics.tutor.average_latency_ms ?? "—"} ms.</p></details>}
    </> : null}
    <Modal title="Bài làm và bằng chứng học tập" open={!!selectedAttempt} onCancel={() => setSelectedAttempt(null)} footer={<Button onClick={() => setSelectedAttempt(null)}>Đóng</Button>} width={720}>
      {result.isLoading ? <LoadingState compact /> : result.isError ? <Alert type="warning" title="Không tải được bài làm" action={<Button onClick={() => void result.refetch()}>Thử lại</Button>} /> : result.data ? <div className="page-stack">
        <div className="evidence-explainer"><strong>{result.data.score == null ? result.data.mastery_status === "needs_review" ? "Chưa có điểm toàn bài" : "Hoạt động đã được ghi nhận" : `Kết quả kiểm tra: ${Math.round(result.data.score)}/100`}</strong><span>{resultLabel(result.data)}{result.data.mastery_status === "needs_review" ? ` · Phần tự chấm: ${result.data.automatic_score ?? "—"}/100; chưa dùng để xác nhận mastery.` : " · Ước lượng hỗ trợ việc học."}</span></div>
        {result.data.reviews?.map((review, index) => <Alert key={index} type="info" title="Nhận xét của phụ huynh / người hướng dẫn" description={review.note || "Đã đánh giá theo tiêu chí."} />)}
        <Collapse items={result.data.questions.map((question, index) => ({ key: question.question_id, label: <span><Tag color={question.correct === true ? "success" : question.correct === false ? "gold" : "default"}>{question.correct === true ? "Đúng" : question.correct === false ? "Cần luyện" : "Chưa chấm tự động"}</Tag>Câu {index + 1} · {question.prompt}</span>, children: <div className="lesson-prose"><p><strong>Bài làm: </strong>{readableResponse(question)}</p><p>{question.explanation}</p></div> }))} />
      </div> : null}
    </Modal>
    {reviewAttempt && <AttemptReviewDialog key={reviewAttempt} attemptId={reviewAttempt} onClose={() => setReviewAttempt(null)} />}
  </Card>;
}
