import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Button, Collapse, Progress, Rate, Tag } from "antd";
import { Modal } from "@/components/ui/Modal";
import { ArrowLeftOutlined, ArrowRightOutlined, CheckCircleOutlined, CheckOutlined, CloudSyncOutlined, ClockCircleOutlined, FlagOutlined, MoonOutlined, ReadOutlined, ReloadOutlined, SunOutlined, TrophyOutlined } from "@ant-design/icons";
import { useQueryClient } from "@tanstack/react-query";
import { useThemeStore } from "@/features/theme/themeStore";
import { useLearningSession, learningError } from "@/features/learning/useLearningSession";
import { type LearningStep } from "@/features/learning/api/learningApi";
import { QuestionRenderer } from "@/features/learning/components/QuestionRenderer";
import { hasAnswer } from "@/features/learning/learningUtils";
import { LessonBlock } from "@/features/learning/components/LessonBlock";
import { TutorPanel } from "@/features/learning/components/TutorPanel";
import { SubjectBadge } from "@/components/ui/SubjectBadge";
import { LoadingState } from "@/components/ui/LoadingState";
import { PomodoroDrawer } from "@/features/student/tasks/PomodoroDrawer";
import { formatDateKey } from "@/features/students/utils/week";

const steps: Array<{ key: LearningStep; label: string; caption: string }> = [
  { key: "overview", label: "Mục tiêu", caption: "Biết mình sẽ học gì" }, { key: "warmup", label: "Khởi động", caption: "Đánh thức kiến thức cũ" },
  { key: "lesson", label: "Khám phá", caption: "Hiểu qua bài và ví dụ" }, { key: "practice", label: "Thực hành", caption: "Tự thử và dùng gợi ý" },
  { key: "exit", label: "Kiểm tra", caption: "Kiểm tra cuối phiên" }, { key: "reflection", label: "Nhìn lại", caption: "Tự đánh giá trước khi nộp" }, { key: "result", label: "Kết quả", caption: "Bước tiếp theo của em" },
];
const masteryLabel = (value: string) => ({ provisional: "Ước lượng tạm thời", confirmed: "Đã xác nhận qua ôn lại", developing: "Đang củng cố", not_assessed: "Chưa đánh giá", needs_review: "Cần người hướng dẫn xem xét", activity_only: "Bằng chứng tham gia", legacy: "Tự báo cáo trước đây" }[value] ?? "Ước lượng tạm thời");

export default function LearningPage() {
  const { taskId = "" } = useParams();
  const navigate = useNavigate(), client = useQueryClient();
  const [lockedAttemptId, setLockedAttemptId] = useState<string | null>(null);
  const learning = useLearningSession(taskId, lockedAttemptId ?? false);
  const { session, attempt, step, answers, blocks, result, saving, conflict } = learning;
  const { isDark, toggleTheme } = useThemeStore();
  const [leaveOpen, setLeaveOpen] = useState(false), [confidence, setConfidence] = useState(3), [difficulty, setDifficulty] = useState(3);
  const [pomodoroOpen, setPomodoroOpen] = useState(false);
  const [hints, setHints] = useState<Record<string, string>>({}), [hintBusy, setHintBusy] = useState<string | null>(null), [hintError, setHintError] = useState<string | null>(null);
  const [otherTab, setOtherTab] = useState(false), [lockRevision, setLockRevision] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const ownsLock = !!attempt && lockedAttemptId === attempt.id;
  const answersBlocked = conflict || otherTab || hintBusy !== null || (attempt?.state === "in_progress" && !ownsLock);
  const readonly = answersBlocked || saving;
  useEffect(() => { heading.current?.focus(); window.scrollTo({ top: 0, behavior: "instant" }); }, [step]);
  useEffect(() => {
    if (!attempt?.id || attempt.state !== "in_progress") return;
    let release: (() => void) | undefined, disposed = false;
    if (!navigator.locks) { queueMicrotask(() => { if (!disposed) setLockedAttemptId(attempt.id); }); return () => { disposed = true; }; }
    void navigator.locks.request(`studyplanner-attempt-${attempt.id}`, { ifAvailable: true }, async lock => {
      if (disposed) return;
      setOtherTab(!lock);
      setLockedAttemptId(lock ? attempt.id : null);
      if (lock) await new Promise<void>(resolve => { release = resolve; });
    });
    return () => { disposed = true; release?.(); };
  }, [attempt?.id, attempt?.state, lockRevision]);
  useEffect(() => {
    if (result) void Promise.all(["student-tasks", "student-dashboard", "parent-dashboard", "progress", "learning-report"].map(key => client.invalidateQueries({ queryKey: [key] })));
  }, [result, client]);
  const hint = async (questionId: string) => {
    if (!attempt) return;
    setHintBusy(questionId); setHintError(null);
    try {
      const reply = await learning.hint(questionId);
      setHints(items => ({ ...items, [questionId]: reply.text ?? reply.hint ?? "Đọc lại ví dụ trong bài và thử từng bước." }));
    } catch (failure) { setHintError(learningError(failure)); }
    finally { setHintBusy(null); }
  };
  const close = async () => { if (!await learning.flush() && learning.dirtyCount) { setLeaveOpen(true); return; } navigate("/student/tasks"); };
  const currentIndex = Math.max(0, steps.findIndex(item => item.key === step));
  const questions = session?.questions.filter(question => question.stage === step) ?? [];
  const allRequiredAnswered = questions.filter(question => question.required).every(question => hasAnswer(answers[question.id]));
  const lessonRead = session?.unit.blocks.filter(block => block.required !== false).every(block => blocks.includes(block.id)) ?? false;
  const canNext = step === "lesson" ? lessonRead : ["warmup", "practice", "exit"].includes(step) ? allRequiredAnswered : true;
  const next = async () => {
    if (step === "overview") { await learning.start(); return; }
    const nextStep = steps[currentIndex + 1]?.key;
    if (nextStep) await learning.checkpoint(nextStep);
  };
  return <div className="learning-shell">
    <a href="#learning-content" className="skip-link">Đến nội dung bài học</a>
    <header className="learning-header"><Button icon={<ArrowLeftOutlined aria-hidden />} type="text" onClick={() => attempt?.state === "in_progress" ? setLeaveOpen(true) : navigate("/student/tasks")}>Lịch học</Button><div className="learning-header-brand"><ReadOutlined /><strong>Study<span>Planner</span></strong><small>Không gian học tập</small></div><div className="learning-header-tools"><span className={`learning-sync ${learning.error || !learning.online ? "is-warning" : ""}`} role="status" aria-live="polite"><CloudSyncOutlined spin={saving} />{saving ? "Đang lưu…" : !learning.online ? "Đang ngoại tuyến" : learning.dirtyCount ? "Có bản nháp" : "Đã đồng bộ"}</span><button type="button" className="icon-button" aria-label="Đồng hồ Pomodoro" onClick={() => setPomodoroOpen(true)}><ClockCircleOutlined /></button><button type="button" className="icon-button" aria-label="Toggle Theme" onClick={toggleTheme}>{isDark ? <SunOutlined /> : <MoonOutlined />}</button></div></header>
    {learning.loading ? <div className="learning-loading"><LoadingState /></div> : !session ? <main className="learning-unavailable"><FlagOutlined /><h1>Chưa thể mở phiên học này</h1><p>{learning.error ?? "Phiên chưa có nội dung học tương tác."}</p><Button type="primary" onClick={() => void learning.reload()} icon={<ReloadOutlined />}>Thử tải lại</Button><Button onClick={() => navigate("/student/tasks")}>Về lịch học</Button></main> : <>
      <div className="learning-topline"><SubjectBadge name={session.task.subject_name ?? "Học tập"} /><span><ClockCircleOutlined /> {session.unit.estimated_minutes} phút dự kiến</span>{session.unit.status === "published" ? <Tag color="success">Nội dung đã phát hành</Tag> : ["preview", "draft"].includes(session.unit.status ?? "") ? <Tag color="gold">Bản xem trước · chưa phát hành</Tag> : null}</div>
      <div className="learning-workspace"><aside className="learning-outline" aria-label="Các bước phiên học"><div className="learning-outline-heading"><span className="learning-kicker">PHIÊN HỌC CỦA EM</span><strong>{session.unit.title}</strong><Progress percent={Math.round(currentIndex / (steps.length - 1) * 100)} showInfo={false} strokeColor="var(--primary)" size="small" /></div>
        <ol>{steps.map((item, index) => <li key={item.key} className={`${step === item.key ? "is-current" : ""} ${index < currentIndex ? "is-done" : ""}`}><button type="button" disabled={index > currentIndex || readonly || step === "result"} aria-current={step === item.key ? "step" : undefined} onClick={() => void learning.checkpoint(item.key)}><span>{index < currentIndex ? <CheckOutlined /> : String(index + 1).padStart(2, "0")}</span><div><strong>{item.label}</strong><small>{item.caption}</small></div></button></li>)}</ol>
        <div className="learning-outline-note"><BulbNote /><p>Mỗi câu trả lời giúp em biết rõ phần nào đã hiểu và phần nào cần luyện thêm.</p></div>
      </aside><main id="learning-content" className="learning-main" tabIndex={-1}>
        {otherTab && <Alert type="warning" showIcon title="Phiên đang mở trong một tab khác" description="Đóng tab đó rồi chọn Tiếp tục tại đây. Bản nháp đang được giữ riêng trên thiết bị này." action={<Button onClick={() => { setLockRevision(value => value + 1); }}>Tiếp tục tại đây</Button>} />}
        {conflict && <Alert type="warning" showIcon title="Có thay đổi từ thiết bị hoặc tab khác" description="Tải lại dữ liệu của hệ thống để tránh ghi đè bài làm mới hơn. Bản nháp chưa đồng bộ sẽ được thay bằng bản hệ thống." action={<Button onClick={() => void learning.reload()}>Tải trạng thái mới</Button>} />}
        {learning.error && !conflict && <Alert type="warning" showIcon title={learning.error} action={session && <Button disabled={!learning.online || otherTab} onClick={() => void learning.flush()}>Đồng bộ lại</Button>} />}
        {hintError && <Alert type="warning" showIcon title={hintError} closable onClose={() => setHintError(null)} />}
        <div className="learning-step-heading"><span className="learning-kicker">{String(currentIndex + 1).padStart(2, "0")} / {steps.length} · {steps[currentIndex].caption}</span><h1 ref={heading} tabIndex={-1}>{step === "overview" ? session.unit.title : step === "warmup" ? "Một chút khởi động" : step === "lesson" ? "Cùng khám phá bài học" : step === "practice" ? "Đến lượt em thử" : step === "exit" ? "Em đã hiểu đến đâu?" : step === "reflection" ? "Nhìn lại trước khi kết thúc" : "Mỗi lần học là một bước tiến"}</h1><p>{step === "overview" ? "Học từng phần, tự thử cách làm, rồi kiểm tra lại. Em có thể tạm nghỉ và tiếp tục đúng chỗ đã lưu." : step === "warmup" ? "Hãy thử nhớ lại. Câu khởi động giúp em chuẩn bị, không dùng để tính điểm cuối phiên." : step === "lesson" ? "Đọc kỹ ví dụ, tự giải thích lại và khám phá các thẻ ghi nhớ trước khi luyện tập." : step === "practice" ? "Tự làm trước khi xin gợi ý. Chưa đúng cũng là cơ hội tìm ra chỗ cần học thêm." : step === "exit" ? "Tự trả lời bằng những gì em vừa học. Giải thích và kết quả sẽ xuất hiện sau khi nộp." : step === "reflection" ? "Tự đánh giá là phản hồi của em; mức nắm vững được ước lượng từ bài làm và những lần ôn lại." : "Xem phần đã hiểu, phần cần luyện và quay lại ôn đúng lúc."}</p></div>
        {step === "overview" && <><section className="learning-objectives"><div className="learning-objectives-icon"><FlagOutlined /></div><div><h2>Sau phiên này, em có thể</h2><ul>{session.unit.objectives.map(objective => <li key={objective.key}><CheckCircleOutlined /><span>{objective.text}</span></li>)}</ul></div></section><div className="learning-journey"><div><ReadOutlined /><strong>Hiểu bài</strong><p>Kiến thức và ví dụ có sẵn</p></div><div><CheckCircleOutlined /><strong>Tự thực hành</strong><p>Lưu từng câu trả lời</p></div><div><TrophyOutlined /><strong>Kiểm tra lại</strong><p>Biết nên ôn phần nào</p></div></div><div className="learning-tip">Nội dung học luôn có sẵn trong phiên. Trợ lý AI hỗ trợ khi em cần một cách giải thích khác.</div></>}
        {step === "lesson" && <div className="learning-lesson">{session.unit.blocks.map(block => <LessonBlock key={block.id} block={block} complete={blocks.includes(block.id)} disabled={readonly} onComplete={() => void learning.checkpoint("lesson", [...new Set([...blocks, block.id])])} />)}{Array.isArray(session.unit.source_manifest) && session.unit.source_manifest.length > 0 && <details className="learning-content-sources"><summary>Nguồn tham khảo của bài học</summary><ul>{session.unit.source_manifest.map((source, index) => <li key={index}>{source.url && /^https?:\/\//.test(source.url) ? <a href={source.url} target="_blank" rel="noreferrer">{source.title ?? source.name ?? "Tài liệu tham khảo"}</a> : source.title ?? source.name ?? "Nguồn chương trình đã lưu"}</li>)}</ul></details>}</div>}
        {["warmup", "practice", "exit"].includes(step) && <div className="learning-question-list">{questions.length ? questions.map((question, index) => <QuestionRenderer key={question.id} question={question} number={index + 1} value={answers[question.id]} onChange={value => learning.answer(question.id, value)} disabled={answersBlocked} allowHints={step !== "exit"} onHint={() => void hint(question.id)} hint={hints[question.id]} hintLoading={hintBusy === question.id} />) : <div className="learning-tip">Phiên này không có câu hỏi ở bước này. Em có thể tiếp tục.</div>}</div>}
        {step === "reflection" && <section className="learning-reflection"><div><h2>Em tự tin đến đâu với bài vừa học?</h2><p>1: còn nhiều chỗ chưa rõ · 5: có thể tự giải thích và vận dụng.</p><Rate count={5} value={confidence} onChange={value => setConfidence(value || 1)} disabled={readonly} aria-label="Tự đánh giá mức tự tin" /></div><div><h2>Bài học khó đến mức nào?</h2><p>1: vừa sức · 5: cần người hướng dẫn hỗ trợ thêm.</p><Rate count={5} value={difficulty} onChange={value => setDifficulty(value || 1)} disabled={readonly} aria-label="Tự đánh giá độ khó" /></div><div className="learning-submit-summary"><CheckCircleOutlined /><p>{session.questions.filter(question => question.required).filter(question => hasAnswer(answers[question.id])).length} / {session.questions.filter(question => question.required).length} câu bắt buộc đã trả lời · {blocks.length} phần bài học đã xem. Sau khi nộp, bài làm được giữ để xem lại.</p></div></section>}
        {step === "result" && (result ? <>{result.mastery_status === "needs_review" && <Alert type="info" showIcon title={result.review_status === "revision_requested" ? "Người hướng dẫn đề nghị em luyện lại" : "Bài tự luận đang chờ phụ huynh đánh giá"} description={`Điểm phần tự chấm: ${result.automatic_score == null ? "chưa có" : `${Math.round(result.automatic_score)}/100`}. Đây chưa phải điểm toàn bài. ${result.reviews?.at(-1)?.note ?? "Phụ huynh mở Báo cáo tiến độ để xem bài và đánh giá theo tiêu chí."}`} />}{result.score_source === "parent-rubric-v1" && <Tag color="blue">Có đánh giá của phụ huynh / người hướng dẫn</Tag>}<section className="learning-result-hero"><div className="learning-result-medal"><TrophyOutlined /></div><div><span className="learning-kicker">ĐÃ LƯU BÀI LÀM CỦA EM</span><h2>{result.mastery_status === "needs_review" ? "Chờ đánh giá tự luận" : result.score == null ? "Đã ghi nhận hoạt động" : `${Math.round(result.score)} / 100`}</h2><p>{result.mastery_status === "needs_review" ? "Bài làm đã được lưu. Chưa có điểm toàn bài hoặc mức nắm vững từ lượt này." : result.score == null ? "Đây là bằng chứng tham gia hoạt động; chưa dùng để kết luận nắm vững kiến thức." : result.score >= 80 ? "Em đã làm tốt. Lần ôn sau giúp kiểm tra xem kiến thức còn được nhớ lâu." : "Em đã có dữ liệu để biết mình cần luyện gì. Đọc lại giải thích ở từng câu nhé."}</p></div></section><div className="learning-result-meta"><div><span>Nắm vững</span><strong>{masteryLabel(result.mastery_status)}</strong>{result.mastery != null && <small>Ước lượng hiện tại: {Math.round(result.mastery)}%</small>}</div><div><span>Lần ôn tiếp theo</span><strong>{result.next_review_at ? formatDateKey(result.next_review_at.slice(0, 10), { day: "numeric", month: "numeric", year: "numeric" }) : "Chưa có lịch ôn"}</strong><small>Xem phiên ôn trong kế hoạch tiếp theo.</small><small>Thời gian tương tác ước lượng: {Math.floor((result.active_seconds ?? 0) / 60)} phút · Lượt {result.attempt_number ?? 1}</small></div></div>{result.objective_scores.length > 0 && <section className="learning-result-objectives"><h2>Kết quả theo mục tiêu</h2>{result.objective_scores.map(objective => <div key={objective.key}><span>{objective.text ?? session.unit.objectives.find(item => item.key === objective.key)?.text ?? objective.key}</span>{objective.score != null ? <Progress percent={Math.round(objective.score)} /> : <Tag>{result.mastery_status === "needs_review" ? "Chờ đánh giá" : "Bằng chứng hoạt động"}</Tag>}</div>)}</section>}<section className="learning-result-answers"><h2>Xem lại bài làm</h2><Collapse items={result.questions.map((question, index) => ({ key: question.question_id, label: <span className="learning-answer-label"><Tag color={question.correct == null ? "default" : question.correct ? "success" : "gold"}>{question.correct == null ? "Đã ghi nhận" : question.correct ? "Đúng" : "Cần luyện thêm"}</Tag><span>Câu {index + 1} · {question.prompt}</span></span>, children: <div className="lesson-prose"><p><strong>Bài làm của em: </strong>{formatAnswer(question.response, session.questions.find(item => item.id === question.question_id)?.options)}</p><p>{question.explanation}</p></div> }))} /></section></> : <Alert type="info" showIcon title="Đang lấy kết quả đã lưu" action={<Button onClick={() => void learning.reload()}>Tải kết quả</Button>} />)}
        <footer className="learning-footer">
          <div>{step !== "overview" && step !== "result" && <Button type="text" icon={<ArrowLeftOutlined aria-hidden />} disabled={readonly} onClick={() => void learning.checkpoint(steps[currentIndex - 1].key)}>Quay lại</Button>}{!canNext && <span className="learning-footer-note">{step === "lesson" ? "Xem đủ nội dung để tiếp tục." : "Trả lời các câu bắt buộc để tiếp tục."}</span>}</div>
          <div>
            <TutorPanel attemptId={attempt?.id} submitted={step === "result"} disabled={conflict || otherTab || !learning.online || saving || step === "exit"} />
            {step === "result" ? <><Button disabled={saving || !learning.online} onClick={() => void learning.start(true)}>Luyện lại</Button><Button type="primary" icon={<ArrowRightOutlined aria-hidden />} onClick={() => navigate("/student/tasks")}>Về lịch học</Button></> : step === "reflection" ? <Button type="primary" size="large" loading={saving} disabled={readonly} onClick={() => void learning.submit(confidence, difficulty)}>Nộp bài và xem kết quả</Button> : <Button type="primary" size="large" loading={saving} disabled={readonly || !canNext} icon={<ArrowRightOutlined aria-hidden />} onClick={() => void next()}>{step === "overview" ? "Bắt đầu học" : step === "exit" ? "Nhìn lại bài làm" : "Tiếp tục"}</Button>}
          </div>
        </footer>
      </main></div>
    </>}
    <PomodoroDrawer open={pomodoroOpen} onClose={() => setPomodoroOpen(false)} />
    <Modal open={leaveOpen} title="Tạm nghỉ phiên học?" onCancel={() => setLeaveOpen(false)} footer={<><Button onClick={() => setLeaveOpen(false)}>Học tiếp</Button><Button onClick={() => navigate("/student/tasks")}>Thoát và giữ bản nháp</Button><Button type="primary" loading={saving} disabled={!learning.online || conflict || otherTab} onClick={() => void close()}>Lưu rồi về lịch học</Button></>}><p>Tiến độ đã đồng bộ có thể tiếp tục trên thiết bị khác. Câu trả lời chưa đồng bộ được giữ trong tab này; quay lại bằng cùng tab để tiếp tục.</p>{learning.dirtyCount > 0 && <Alert type="warning" showIcon title={`Còn ${learning.dirtyCount} câu chưa đồng bộ`} />}</Modal>
  </div>;
}
function BulbNote() { return <span className="learning-outline-icon"><ReadOutlined /></span>; }
function formatAnswer(value: unknown, options?: Array<{ id: string; text: string }>): string {
  if (value == null) return "Chưa trả lời";
  if (Array.isArray(value)) return value.map(id => options?.find(option => option.id === id)?.text ?? String(id)).join(" · ");
  if (typeof value === "object") return Object.entries(value).map(([left, right]) => `${left} → ${right}`).join(" · ");
  return options?.find(option => option.id === value)?.text ?? String(value);
}
