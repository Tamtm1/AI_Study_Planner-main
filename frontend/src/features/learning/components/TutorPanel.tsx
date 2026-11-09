import { useRef, useState } from "react";
import { Alert, Button, Drawer, Input, Tag } from "antd";
import { BulbOutlined, MessageOutlined, SendOutlined, ThunderboltOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { learningApi, type TutorReply } from "../api/learningApi";
import { learningError } from "../useLearningSession";

const actions = [{ key: "explain", label: "Giải thích dễ hơn" }, { key: "example", label: "Cho ví dụ tương tự" }, { key: "hint", label: "Gợi ý cách làm" }, { key: "feedback", label: "Nhìn lại cách làm" }] as const;
type TutorAction = typeof actions[number]["key"];
export function TutorPanel({ attemptId, disabled, submitted = false }: { attemptId: string | undefined; disabled?: boolean; submitted?: boolean }) {
  const [open, setOpen] = useState(false), [input, setInput] = useState("");
  const [ready, setReady] = useState(false);
  const [messages, setMessages] = useState<Array<{ request: string; reply: TutorReply }>>([]);
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const pending = useRef<{ eventId: string; action: TutorAction; message: string } | null>(null);
  const status = useQuery({ queryKey: ["learning-status"], queryFn: learningApi.status, staleTime: 60_000, retry: false });
  const ask = async (action: TutorAction, text = input) => {
    if (!ready || !attemptId || disabled || busy) return;
    setBusy(true); setError(null);
    if (pending.current?.action !== action || pending.current.message !== text) pending.current = { eventId: crypto.randomUUID(), action, message: text };
    try {
      const reply = await learningApi.tutor(attemptId, { event_id: pending.current.eventId, action, message: text || undefined });
      setMessages(items => [...items, { request: text || actions.find(item => item.key === action)!.label, reply }]); setInput(""); pending.current = null;
    } catch (failure) { setError(learningError(failure)); }
    finally { setBusy(false); }
  };
  const available = status.data?.tutor.configured;
  return <>
    <Button icon={<MessageOutlined />} onClick={() => { setReady(false); setOpen(true); }} className="learning-tutor-launch">Trợ lý học tập</Button>
    <Drawer title={<span><ThunderboltOutlined /> Cùng em hiểu bài</span>} open={open} afterOpenChange={setReady} onClose={() => setOpen(false)} size={420} className="learning-tutor-drawer">
      <section aria-label="Nội dung trợ lý học tập" aria-busy={!ready || busy}>
      <div className="tutor-intro"><div className="tutor-intro-icon"><BulbOutlined /></div><h3>Thử một cách giải thích khác</h3><p>Trợ lý bám theo bài đang học, giúp em hiểu và tự tìm lời giải. Kết quả học được chấm từ bài làm của em.</p><Tag color={available ? "processing" : "default"}>{available ? "Gemini đã cấu hình" : "Có hướng dẫn dự phòng"}</Tag></div>
      {!attemptId && <Alert type="info" showIcon title="Bắt đầu phiên để dùng trợ lý" />}
      <div className="tutor-actions">{actions.filter(action => action.key !== "feedback" || submitted).map(action => <Button key={action.key} disabled={!ready || !attemptId || disabled || busy} onClick={() => void ask(action.key, "")}>{action.label}</Button>)}</div>
      <div className="tutor-conversation" aria-live="polite">{messages.map((entry, index) => <div key={index}><div className="tutor-request">{entry.request}</div><div className="tutor-reply"><span className="method-tag">{entry.reply.source === "gemini" ? `Gemini${entry.reply.model ? ` · ${entry.reply.model}` : ""}` : "Hướng dẫn có sẵn"}</span><p>{entry.reply.text}</p>{entry.reply.advisory_only && <Alert type="info" title="Phản hồi AI tham khảo theo tiêu chí; không thay đổi điểm hay mức nắm vững." />}{entry.reply.assessments?.map(assessment => <div className="tutor-rubric-feedback" key={assessment.question_id}>{assessment.criteria.map(criterion => <div key={criterion.key}>{criterion.evidence && <blockquote>“{criterion.evidence}”</blockquote>}<p>{criterion.feedback}</p></div>)}{assessment.confidence < .8 && <small>Phần này cần người hướng dẫn xem lại.</small>}</div>)}{entry.reply.follow_up && <p><strong>Thử nghĩ thêm: </strong>{entry.reply.follow_up}</p>}{entry.reply.remaining_requests != null && <small>Còn {entry.reply.remaining_requests} lượt hỗ trợ trong phiên.</small>}</div></div>)}</div>
      {error && <Alert type="warning" showIcon title={error} />}
      <label className="tutor-input-label" htmlFor="tutor-question">Em đang vướng ở đâu?</label><Input.TextArea id="tutor-question" value={input} onChange={event => setInput(event.target.value)} autoSize={{ minRows: 3, maxRows: 6 }} maxLength={700} placeholder="Ví dụ: Em chưa hiểu vì sao phải thực hiện phép nhân trước…" disabled={!ready || !attemptId || disabled || busy} />
      <Button type="primary" icon={<SendOutlined />} loading={busy} disabled={!ready || !attemptId || disabled || !input.trim()} onClick={() => void ask("explain")} block style={{ marginTop: 12 }}>Gửi câu hỏi</Button>
      <p className="tutor-footnote">Nếu giải thích chưa đúng hoặc chưa rõ, đối chiếu phần bài học và hỏi người hướng dẫn.</p>
      </section>
    </Drawer>
  </>;
}
