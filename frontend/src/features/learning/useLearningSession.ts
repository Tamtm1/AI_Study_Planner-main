import { useCallback, useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { InteractionClock } from "./interactionClock";
import { useAuthStore } from "@/features/auth/store/authStore";
import { attemptValue, learningApi, type Answer, type LearningAttempt, type LearningResult, type LearningSession, type LearningStep } from "./api/learningApi";

type Draft = { attemptId: string; versionId: string; answers: Record<string, Answer>; dirty: string[]; step: LearningStep; blocks: string[]; writes?: Array<[string, PendingWrite]> };
type PendingWrite = { eventId: string; value: string };
const normalizeStep = (value: unknown): LearningStep => {
  if (value === "objectives") return "overview";
  if (value === "learn") return "lesson";
  return ["overview", "warmup", "lesson", "practice", "exit", "reflection", "result"].includes(String(value)) ? value as LearningStep : "overview";
};
export function learningError(error: unknown): string {
  if (!navigator.onLine) return "Mất kết nối. Bản nháp đang được giữ trên thiết bị này; kết nối lại để đồng bộ.";
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    const code = typeof detail === "string" ? detail : detail?.code;
    if (["learning_content_unavailable", "LEARNING_CONTENT_UNAVAILABLE"].includes(code)) return "Phiên này chưa có bài học đủ điều kiện. Nhờ phụ huynh chọn bài được hỗ trợ hoặc tạo lại kế hoạch.";
    if (code === "no_more_hints") return "Em đã xem đủ gợi ý cho câu này. Đọc lại ví dụ và thử tự làm bước tiếp theo.";
    if (code === "attempt_daily_limit") return "Em đã dùng hết 5 lượt học bài này hôm nay. Kết quả cũ vẫn được lưu; em có thể học lại vào ngày mai.";
    if (["assessment_tutor_unavailable", "assessment_hint_unavailable"].includes(code)) return "Hãy tự làm kiểm tra cuối phiên. Sau khi nộp, trợ lý sẽ giúp em xem lại cách làm.";
    if (error.response?.status === 409) return "Phiên này đã thay đổi ở nơi khác. Tải trạng thái mới nhất trước khi tiếp tục.";
    if (error.response?.status === 401) return "Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục bản nháp.";
    if (code === "required_responses_missing" || code === "attempt_incomplete") return "Hãy làm đủ câu hỏi và nội dung bắt buộc trước khi nộp.";
    if (error.response?.status === 429) return "Đã đạt giới hạn hỗ trợ trong phiên. Em vẫn có thể học và nộp bài bình thường.";
    if (error.response?.status === 404) return "Phiên học chưa có nội dung hoặc không còn khả dụng. Quay lại lịch để chọn phiên khác.";
  }
  return "Chưa thể lưu lên hệ thống. Bản nháp vẫn được giữ; hãy thử đồng bộ lại.";
}

export function useLearningSession(taskId: string, activityOwner: boolean | string = true) {
  const userId = useAuthStore(state => state.user?.id);
  const key = `learning-draft:${userId}:${taskId}`;
  const [session, setSession] = useState<LearningSession | null>(null);
  const [attempt, setAttempt] = useState<LearningAttempt | null>(null);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [blocks, setBlocks] = useState<string[]>([]);
  const [step, setStep] = useState<LearningStep>("overview");
  const [result, setResult] = useState<LearningResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [dirtyCount, setDirtyCount] = useState(0);
  const state = useRef({ session, attempt, answers, blocks, step });
  const dirty = useRef(new Set<string>());
  const writes = useRef(new Map<string, PendingWrite>());
  const queue = useRef<Promise<void>>(Promise.resolve());
  const serialize = useCallback(<T,>(action: () => Promise<T>): Promise<T> => {
    const next = queue.current.then(action);
    queue.current = next.then(() => undefined, () => undefined);
    return next;
  }, []);
  const startEvent = useRef(crypto.randomUUID());
  const conflictRef = useRef(false);
  const gone = useRef(false);
  const [timingClientId] = useState(() => {
    try {
      const old = sessionStorage.getItem("learning-timing-client");
      const id = old ?? crypto.randomUUID(); sessionStorage.setItem("learning-timing-client", id); return id;
    } catch { return crypto.randomUUID(); }
  });
  const activityAllowed = activityOwner === true || activityOwner === attempt?.id;
  const canWrite = useRef(activityAllowed);
  canWrite.current = activityAllowed;
  state.current = { session, attempt, answers, blocks, step };
  const persist = useCallback(() => {
    const current = state.current;
    if (!current.attempt || !current.session) return;
    try {
      sessionStorage.setItem(key, JSON.stringify({ attemptId: current.attempt.id, versionId: current.session.unit.version_id, answers: current.answers, dirty: [...dirty.current], step: current.step, blocks: current.blocks, writes: [...writes.current] } satisfies Draft));
    } catch { /* Memory remains usable if private browsing blocks session storage. */ }
  }, [key]);
  const adopt = useCallback((next: LearningAttempt) => {
    const normalized = { ...next, step: normalizeStep(next.step) };
    state.current.attempt = normalized; setAttempt(normalized);
  }, []);
  const restore = useCallback((value: LearningSession, discard = false) => {
    const oldAttemptId = state.current.attempt?.id;
    state.current.session = value; setSession(value);
    const current = value.attempt;
    setAttempt(current); state.current.attempt = current;
    const nextAnswers = Object.fromEntries((current?.responses ?? []).map(item => [item.question_id, item.response]));
    let nextBlocks = current?.completed_blocks ?? [];
    let nextStep = normalizeStep(current?.step);
    dirty.current.clear();
    if (oldAttemptId !== current?.id) writes.current.clear();
    if (!discard && current?.state === "in_progress") {
      try {
        const draft = JSON.parse(sessionStorage.getItem(key) ?? "null") as Draft | null;
        if (draft?.attemptId === current.id && draft.versionId === value.unit.version_id) {
          Object.assign(nextAnswers, draft.answers);
          if (draft.writes) writes.current = new Map(draft.writes);
          draft.dirty.forEach(id => dirty.current.add(id));
          nextBlocks = [...new Set([...nextBlocks, ...draft.blocks])]; nextStep = draft.step;
        }
      } catch { /* Ignore an invalid draft. */ }
    }
    if (current && ["graded", "submitted"].includes(current.state)) nextStep = "result";
    setAnswers(nextAnswers); state.current.answers = nextAnswers;
    setBlocks(nextBlocks); state.current.blocks = nextBlocks;
    setStep(nextStep); state.current.step = nextStep;
    setDirtyCount(dirty.current.size);
  }, [key]);
  const load = useCallback(async (discard = false) => {
    setLoading(true); setError(null);
    try {
      const value = await learningApi.session(taskId);
      if (gone.current) return;
      if (discard) { sessionStorage.removeItem(key); writes.current.clear(); }
      restore(value, discard); setConflict(false); conflictRef.current = false;
      if (value.attempt && ["graded", "submitted"].includes(value.attempt.state)) setResult(await learningApi.result(value.attempt.id));
    } catch (failure) { if (!gone.current) setError(learningError(failure)); }
    finally { if (!gone.current) setLoading(false); }
  }, [taskId, key, restore]);
  useEffect(() => { gone.current = false; void load(); return () => { gone.current = true; persist(); }; }, [load, persist]);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    const beforeUnload = (event: BeforeUnloadEvent) => { persist(); if (dirty.current.size) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("online", update); window.addEventListener("offline", update); window.addEventListener("beforeunload", beforeUnload);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); window.removeEventListener("beforeunload", beforeUnload); };
  }, [persist]);
  const fail = (failure: unknown) => {
    if (isAxiosError(failure) && failure.response?.status === 409) { setConflict(true); conflictRef.current = true; }
    setError(learningError(failure)); persist();
  };
  const eventFor = (name: string, payload: unknown) => {
    const value = JSON.stringify({ attemptId: state.current.attempt?.id, payload }), old = writes.current.get(name);
    if (old?.value === value) return old.eventId;
    const eventId = crypto.randomUUID(); writes.current.set(name, { eventId, value }); return eventId;
  };
  const flushNow = useCallback(async (): Promise<boolean> => {
    if (!canWrite.current && state.current.attempt?.state === "in_progress") return false;
    if (!state.current.attempt || state.current.attempt.state !== "in_progress" || conflictRef.current) return !conflictRef.current;
    if (!navigator.onLine) { setError(learningError(null)); return false; }
    const pending = (async () => {
      setSaving(true);
      try {
        for (const questionId of [...dirty.current]) {
          const current = state.current, response = current.answers[questionId];
          if (response === undefined) { dirty.current.delete(questionId); continue; }
          const body = { revision: current.attempt!.revision, question_id: questionId, response };
          const eventId = eventFor(questionId, { question_id: questionId, response });
          const next = attemptValue(await learningApi.response(current.attempt!.id, { event_id: eventId, ...body }));
          adopt(next); writes.current.delete(questionId);
          if (JSON.stringify(state.current.answers[questionId]) === JSON.stringify(response)) dirty.current.delete(questionId);
          setDirtyCount(dirty.current.size); persist();
        }
        if (dirty.current.size) return flushNow();
        setError(null); return true;
      } catch (failure) { fail(failure); return false; }
      finally { setSaving(false); }
    })();
    return pending;
    // The mutable state ref serializes revisions without replacing a newer local answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adopt, persist]);
  const flush = useCallback(() => serialize(flushNow), [serialize, flushNow]);
  useEffect(() => { if (!activityAllowed || !online || !dirtyCount || conflict) return; const timer = setTimeout(() => void flush(), 650); return () => clearTimeout(timer); }, [dirtyCount, answers, online, conflict, flush, activityAllowed]);
  const answer = (id: string, response: Answer) => {
    const next = { ...state.current.answers, [id]: response };
    state.current.answers = next; setAnswers(next); dirty.current.add(id); setDirtyCount(dirty.current.size); persist();
  };
  const checkpointNow = async (nextStep: LearningStep, nextBlocks = state.current.blocks): Promise<boolean> => {
    if (!await flushNow()) return false;
    if (!state.current.attempt) return false;
    setSaving(true);
    try {
      const body = { step: nextStep, completed_blocks: nextBlocks };
      const next = attemptValue(await learningApi.checkpoint(state.current.attempt.id, { ...body, revision: state.current.attempt.revision, event_id: eventFor("checkpoint", body) }));
      adopt(next); writes.current.delete("checkpoint");
      setStep(nextStep); state.current.step = nextStep; setBlocks(nextBlocks); state.current.blocks = nextBlocks; persist(); setError(null); return true;
    } catch (failure) { fail(failure); return false; }
    finally { setSaving(false); }
  };
  const checkpoint = (nextStep: LearningStep, nextBlocks = state.current.blocks) => serialize(() => checkpointNow(nextStep, nextBlocks));
  const start = (retry = false) => serialize(async () => {
    setSaving(true); setError(null);
    try {
      const next = attemptValue(await learningApi.start(taskId, startEvent.current, retry));
      adopt(next);
      // The server pins randomized items when an attempt starts. Replace the preview questions.
      const pinned = await learningApi.session(taskId);
      restore(pinned); startEvent.current = crypto.randomUUID();
      const resumedStep = normalizeStep(pinned.attempt?.step ?? next.step);
      setStep(resumedStep === "overview" ? "warmup" : resumedStep); state.current.step = resumedStep === "overview" ? "warmup" : resumedStep;
      if (pinned.attempt?.state === "graded") setResult(await learningApi.result(pinned.attempt.id));
      else {
        setResult(null);
        if (resumedStep === "overview") {
          const body = { step: "warmup" as const, completed_blocks: pinned.attempt?.completed_blocks ?? [] };
          adopt(attemptValue(await learningApi.checkpoint(next.id, { ...body, revision: pinned.attempt?.revision ?? next.revision, event_id: eventFor("checkpoint", body) })));
          writes.current.delete("checkpoint");
        }
      }
      persist();
    } catch (failure) { fail(failure); }
    finally { setSaving(false); }
  });
  const submit = (confidence: number, difficulty: number) => serialize(async () => {
    const payload = { confidence_rating: confidence, difficulty_rating: difficulty };
    const fingerprint = JSON.stringify({ attemptId: state.current.attempt?.id, payload });
    const retrying = writes.current.get("submit")?.value === fingerprint;
    if (!retrying && !await checkpointNow("reflection")) return;
    setSaving(true);
    try {
      const eventId = eventFor("submit", payload);
      persist();
      const value = await learningApi.submit(state.current.attempt!.id, { event_id: eventId, ...payload });
      const resolved = "attempt_id" in value ? value : value.result ?? await learningApi.result(state.current.attempt!.id);
      setResult(resolved); setStep("result"); state.current.step = "result";
      if (state.current.attempt) adopt({ ...state.current.attempt, state: "graded", step: "result", score: resolved.score });
      sessionStorage.removeItem(key); setError(null);
    } catch (failure) { fail(failure); }
    finally { setSaving(false); }
  });
  const hint = (questionId: string) => serialize(async () => {
    if (!await flushNow() || !state.current.attempt) throw new Error("Unsaved answers");
    const id = state.current.attempt.id;
    const reply = await learningApi.hint(id, questionId, eventFor(`hint:${questionId}`, { questionId }));
    if (reply.attempt) adopt(reply.attempt);
    else adopt(attemptValue(await learningApi.attempt(id)));
    writes.current.delete(`hint:${questionId}`); persist();
    return reply;
  });
  // Timing never changes answer revisions. It is an estimate of foreground interaction,
  // with a 90-second reading grace period and a server-bounded, single-device lease.
  const timingAttemptId = attempt?.id, timingState = attempt?.state;
  useEffect(() => {
    if (!activityAllowed || !timingAttemptId || timingState !== "in_progress" || !online || conflict) return;
    const attemptId = timingAttemptId, clientId = timingClientId;
    let active = false, busy = false, disposed = false;
    let pending: { event_id: string; client_id: string; elapsed_seconds: number; active: boolean } | null = null;
    const foreground = () => document.visibilityState === "visible" && document.hasFocus();
    const clock = new InteractionClock(Date.now(), foreground());
    const pulse = async () => {
      if (disposed || busy || !navigator.onLine || conflictRef.current) return;
      clock.sample(Date.now(), foreground());
      const nextActive = clock.active;
      if (!pending && !nextActive && !active) return;
      if (!pending) {
        pending = { event_id: crypto.randomUUID(), client_id: clientId, active: nextActive,
          elapsed_seconds: clock.takeSeconds() };
        active = nextActive;
      }
      busy = true;
      try {
        const value = await learningApi.heartbeat(attemptId, pending);
        pending = null;
        const seconds = "attempt" in value ? value.attempt.active_seconds : value.active_seconds;
        if (!disposed && seconds !== undefined) setAttempt(previous => {
          if (!previous || previous.id !== attemptId) return previous;
          const next = { ...previous, active_seconds: seconds }; state.current.attempt = next; return next;
        });
      } catch (failure) {
        if (isAxiosError(failure) && failure.response?.status === 409) {
          pending = null; active = false;
          if (failure.response.data?.detail === "attempt_state_conflict") disposed = true;
          else { conflictRef.current = true; setConflict(true); }
        }
      } finally { busy = false; if (!disposed && !pending && clock.active !== active) void pulse(); }
    };
    const interact = () => { clock.sample(Date.now(), foreground(), true); if (!active) void pulse(); };
    const visibility = () => { clock.sample(Date.now(), foreground(), foreground()); void pulse(); };
    const events = ["pointerdown", "keydown", "scroll", "pointermove"] as const;
    events.forEach(name => window.addEventListener(name, interact, { passive: true }));
    document.addEventListener("visibilitychange", visibility); window.addEventListener("focus", visibility); window.addEventListener("blur", visibility);
    const timer = setInterval(() => void pulse(), 30_000); void pulse();
    return () => {
      disposed = true; clearInterval(timer);
      if (active && !busy && navigator.onLine) {
        clock.sample(Date.now(), false);
        const elapsed = clock.takeSeconds();
        void learningApi.heartbeat(attemptId, { event_id: crypto.randomUUID(), client_id: clientId, elapsed_seconds: elapsed, active: false }).catch(() => undefined);
      }
      events.forEach(name => window.removeEventListener(name, interact));
      document.removeEventListener("visibilitychange", visibility); window.removeEventListener("focus", visibility); window.removeEventListener("blur", visibility);
    };
  }, [activityAllowed, timingAttemptId, timingState, online, conflict, timingClientId]);
  return { session, attempt, answers, blocks, step, result, loading, saving, online, dirtyCount, error, conflict, answer, checkpoint, start, submit, flush, hint, reload: () => load(true), updateAttempt: adopt };
}
