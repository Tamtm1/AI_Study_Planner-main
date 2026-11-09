import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Input, InputNumber, Tag } from "antd";
import { Modal } from "@/components/ui/Modal";
import { learningApi, type ReviewInput } from "../api/learningApi";
import { learningError } from "../useLearningSession";
import { LoadingState } from "@/components/ui/LoadingState";

export function AttemptReviewDialog({ attemptId, onClose }: { attemptId: string; onClose: () => void }) {
  const client = useQueryClient();
  const details = useQuery({ queryKey: ["learning-review", attemptId], queryFn: () => learningApi.reviewDetails(attemptId), retry: false });
  const [scores, setScores] = useState<Record<string, number | null>>({});
  const [note, setNote] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const pending = useRef<{ payload: string; eventId: string } | null>(null);
  const data = details.data;
  const criteria = data?.questions.flatMap(q => q.criteria.map(c => ({ ...c, question_id: q.question_id }))) ?? [];
  const complete = criteria.length > 0 && criteria.every(c => scores[`${c.question_id}:${c.key}`] != null);
  const save = async (decision: ReviewInput["decision"]) => {
    if (!data || busy) return;
    const body = { version_id: data.version_id, revision: data.revision, decision, note,
      criteria: decision === "completed" ? criteria.map(c => ({ question_id: c.question_id, key: c.key, score: scores[`${c.question_id}:${c.key}`]! })) : [] };
    const payload = JSON.stringify(body);
    if (pending.current?.payload !== payload) pending.current = { payload, eventId: crypto.randomUUID() };
    setBusy(true); setError(null);
    try {
      await learningApi.review(attemptId, { ...body, event_id: pending.current.eventId });
      await Promise.all(["learning-report", "learning-result", "learning-review", "parent-dashboard", "student-dashboard", "progress"].map(key => client.invalidateQueries({ queryKey: [key] })));
      onClose();
    } catch (failure) { setError(learningError(failure)); }
    finally { setBusy(false); }
  };
  return <Modal open title="Đánh giá bài tự luận" width={720} onCancel={() => !busy && onClose()} footer={data?.review_status === "pending" ? <div className="review-actions">
    <Button disabled={busy} onClick={onClose}>Đóng</Button>
    <Button disabled={busy || !note.trim()} onClick={() => void save("revision_requested")}>Yêu cầu luyện lại</Button>
    <Button type="primary" loading={busy} disabled={!complete} onClick={() => void save("completed")}>Lưu đánh giá</Button>
  </div> : <Button onClick={onClose}>Đóng</Button>}>
    <Alert type="info" showIcon title="Đánh giá của phụ huynh / người hướng dẫn" description="Đọc bài làm và chấm từng tiêu chí theo mức tối đa. Kết quả hỗ trợ kế hoạch học, không phải điểm chính thức hay xác nhận của giáo viên. Không sửa câu trả lời của con." />
    {details.isLoading ? <LoadingState compact /> : details.isError ? <Alert type="warning" title="Không tải được tiêu chí đánh giá" action={<Button onClick={() => void details.refetch()}>Thử lại</Button>} /> : data ? <div className="review-content">
      {error && <Alert type="warning" title={error} action={<Button onClick={() => void details.refetch()}>Tải trạng thái mới</Button>} />}
      {data.questions.map((question, index) => <section key={question.question_id} className="review-question">
        <h3>Câu {index + 1}: {question.prompt}</h3>
        <blockquote>{String(question.response ?? "Chưa trả lời")}</blockquote>
        {question.criteria.map((criterion, criterionIndex) => {
          const id = `rubric-${index}-${criterionIndex}`, key = `${question.question_id}:${criterion.key}`;
          return <div key={key} className="review-criterion"><label htmlFor={id}>{criterion.text}<small>Tối đa {criterion.max_score} điểm</small></label>
            <InputNumber id={id} aria-label={`Điểm tiêu chí ${criterionIndex + 1} câu ${index + 1}`} min={0} max={criterion.max_score} step={0.25} value={scores[key]} disabled={busy || data.review_status !== "pending"} onChange={value => setScores(old => ({ ...old, [key]: value }))} />
          </div>;
        })}
      </section>)}
      {data.review_status === "pending" && <div><label htmlFor="review-note">Nhận xét / hướng dẫn bổ sung</label><Input.TextArea id="review-note" value={note} onChange={e => setNote(e.target.value)} disabled={busy} maxLength={2000} autoSize={{ minRows: 3, maxRows: 8 }} /><p className="muted">Cần nhận xét khi yêu cầu luyện lại. Lượt đã nộp được giữ nguyên; con bắt đầu một lượt mới để bổ sung.</p></div>}
      {data.history.map(item => <div key={item.id} className="soft-panel"><Tag>{item.decision === "completed" ? "Đã đánh giá" : "Yêu cầu luyện lại"}</Tag><p>{item.note || "Đã lưu điểm theo tiêu chí."}</p><small>{item.created_at} UTC · Phụ huynh / người hướng dẫn</small></div>)}
    </div> : null}
  </Modal>;
}
