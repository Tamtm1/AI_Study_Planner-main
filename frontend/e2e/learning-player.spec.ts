import { expect, test, type BrowserContext, type Page } from "@playwright/test";

// UI resilience tests isolate the public HTTP contract. Real scoring/storage gates live
// in Worker/Python integration tests; no mock data is used by the product.
const taskId = "10000000-0000-4000-8000-000000000001";
const attemptId = "10000000-0000-4000-8000-000000000002";
const questions = [
  { id: "10000000-0000-4000-8000-000000000011", type: "single_choice", stage: "warmup", objective_key: "sum", prompt: "Số nào là số tự nhiên?", options: [{ id: "a", text: "Số 2" }, { id: "b", text: "Âm 2" }], weight: 1, required: true },
  { id: "10000000-0000-4000-8000-000000000012", type: "numeric", stage: "practice", objective_key: "sum", prompt: "Tính 12 + 8", options: [], weight: 1, required: true },
  { id: "10000000-0000-4000-8000-000000000013", type: "single_choice", stage: "exit", objective_key: "sum", prompt: "Tính 15 + 7", options: [{ id: "a", text: "Kết quả 22" }, { id: "b", text: "Kết quả 21" }], weight: 1, required: true },
];
const unit = { id: "unit1", version_id: "version1", title: "Cộng các số tự nhiên", estimated_minutes: 25, status: "preview", objectives: [{ key: "sum", text: "Tính và giải thích được tổng hai số tự nhiên." }], source_manifest: [{ title: "Nội dung kiểm thử", url: "https://example.com/source" }], blocks: [{ id: "explain", type: "explanation", title: "Cộng để tìm tổng", body: "Cộng là gộp hai lượng để tìm tổng.\n\nVí dụ: 12 + 8 = 20.", required: true }, { id: "cards", type: "flashcards", title: "Thử nhớ lại", body: "Tự trả lời trước khi lật thẻ.", items: [{ id: "card1", front: "Đổi chỗ hai số hạng?", back: "Tổng không thay đổi." }], required: true }] };
type MockAttempt = { id: string; state: string; step: string; revision: number; responses: Array<{ question_id: string; response: unknown; hint_count: number }>; completed_blocks: string[]; score: number | null };
async function setup(context: BrowserContext, tutorGate = Promise.resolve()) {
  let attempt: MockAttempt | null = null;
  let failResponse = false, failSubmit = false, revisionConflict = false, writes = 0, attemptNumber = 0;
  let interactionSeconds = 0, heartbeatActive = false; const heartbeatEvents = new Set<string>();
  const submitted = new Map<string, { attemptId: string; payload: string }>();
  const events = new Set<string>();
  const headers = { "access-control-allow-origin": process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173", "access-control-allow-credentials": "true", "content-type": "application/json" };
  await context.addInitScript(() => localStorage.setItem("app_theme", "light"));
  await context.route("**/api/v1/**", async route => {
    const path = new URL(route.request().url()).pathname, method = route.request().method();
    const data = method === "POST" || method === "PUT" ? route.request().postDataJSON() : {};
    const reply = async (value: unknown, status = 200) => route.fulfill({ status, headers, body: JSON.stringify({ data: value }) });
    if (path.endsWith("/auth/refresh")) return reply({ access_token: "ui-test-token", token_type: "bearer" });
    if (path.endsWith("/auth/me")) return reply({ id: "student-user", email: "student@example.com", full_name: "Minh Anh", role: "student" });
    if (path.endsWith("/learning/status")) return reply({ enabled: true, content_preview: true, authoring: { state: "misconfigured", configured: false }, tutor: { state: "misconfigured", configured: false, max_requests_per_attempt: 8 } });
    const session = () => ({ task: { id: taskId, title: unit.title, subject_name: "Toán", estimated_minutes: 25, status: attempt?.state === "graded" ? "completed" : attempt ? "in_progress" : "pending", scheduled_start: "2026-10-05T12:00:00Z", scheduled_end: "2026-10-05T12:25:00Z" }, unit, questions: questions.map(question => attempt && question.stage === "practice" ? { ...question, prompt: "Biến thể đã lưu: tính 12 + 8" } : question), attempt, completion_policy: "assessment_required" });
    if (path.endsWith("/learning-session")) return reply(session());
    if (path.endsWith("/attempts")) {
      if (!attempt || data.retry && attempt.state === "graded") attempt = { id: ++attemptNumber === 1 ? attemptId : `10000000-0000-4000-8000-${String(attemptNumber + 100).padStart(12, "0")}`, state: "in_progress", step: "objectives", revision: 0, responses: [], completed_blocks: [], score: null };
      return reply({ attempt, resumed: false }, 201);
    }
    if (path.endsWith(`/${attemptId}`)) return reply(session());
    if (path.endsWith("/checkpoint")) {
      if (!attempt) return reply({}, 404);
      if (data.revision !== attempt.revision) return route.fulfill({ status: 409, headers, body: JSON.stringify({ detail: "attempt_revision_conflict" }) });
      attempt.step = data.step; attempt.completed_blocks = data.completed_blocks; attempt.revision++;
      return reply({ attempt });
    }
    if (path.endsWith("/responses")) {
      if (!attempt) return reply({}, 404);
      if (revisionConflict) return route.fulfill({ status: 409, headers, body: JSON.stringify({ detail: "attempt_revision_conflict" }) });
      if (!events.has(data.event_id)) {
        events.add(data.event_id); writes++;
        const previous = attempt.responses.find(response => response.question_id === data.question_id);
        if (previous) previous.response = data.response;
        else attempt.responses.push({ question_id: data.question_id, response: data.response, hint_count: 0 });
        attempt.revision++;
      }
      if (failResponse) { failResponse = false; return route.abort("failed"); }
      return reply({ attempt, idempotent: events.has(data.event_id) });
    }
    if (path.endsWith("/heartbeat")) {
      if (!heartbeatEvents.has(data.event_id)) { heartbeatEvents.add(data.event_id); interactionSeconds += data.elapsed_seconds; heartbeatActive = data.active; }
      return reply({ active_seconds: interactionSeconds });
    }
    if (path.endsWith("/hint")) {
      if (!attempt) return reply({}, 404);
      attempt.revision++;
      return reply({ attempt, text: "Tách 8 thành 5 + 3 rồi cộng lần lượt.", hint_count: 1 });
    }
    if (path.endsWith("/tutor")) {
      await tutorGate;
      return reply({ source: "fallback", text: "Đọc ví dụ trong bài, thử gộp hai nhóm số rồi đếm tổng.", remaining_requests: 8 });
    }
    const result = () => ({ attempt_id: attempt?.id ?? attemptId, state: "graded", score: 100, objective_scores: [{ key: "sum", score: 100 }], questions: questions.map(question => ({ question_id: question.id, prompt: question.prompt, response: attempt?.responses.find(answer => answer.question_id === question.id)?.response, score: 100, correct: true, explanation: "Gộp hai số hạng để tìm tổng và kiểm tra lại." })), mastery: 85, mastery_status: "provisional", next_review_at: "2026-10-12" });
    if (path.endsWith("/submit")) {
      if (!attempt) return reply({}, 404);
      const old = submitted.get(data.event_id), payload = JSON.stringify({ confidence: data.confidence_rating, difficulty: data.difficulty_rating });
      if (old && (old.attemptId !== attempt.id || old.payload !== payload)) return route.fulfill({ status: 409, headers, body: JSON.stringify({ detail: "event_id_conflict" }) });
      if (!old) submitted.set(data.event_id, { attemptId: attempt.id, payload });
      attempt.state = "graded"; attempt.score = 100;
      if (failSubmit) { failSubmit = false; return route.abort("failed"); }
      return reply({ attempt });
    }
    if (path.endsWith("/result")) return reply(result());
    return reply({});
  });
  return { interactionSeconds: () => interactionSeconds, heartbeatActive: () => heartbeatActive, heartbeatCount: () => heartbeatEvents.size, failNextSubmit: () => { failSubmit = true; }, submissionCount: () => submitted.size, failNextResponse: () => { failResponse = true; }, conflictNextResponse: () => { revisionConflict = true; }, allowResponses: () => { revisionConflict = false; }, writeCount: () => writes, current: () => attempt };
}
async function open(page: Page) {
  await page.goto(`/student/tasks/${taskId}/learn`);
  await expect(page.getByRole("heading", { level: 1, name: unit.title })).toBeVisible();
  await page.getByRole("button", { name: "Bắt đầu học", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Một chút khởi động" })).toBeVisible();
}
async function goToPractice(page: Page) {
  await page.getByRole("radio", { name: /Số 2/ }).check();
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Cùng khám phá bài học" })).toBeVisible();
  await page.getByRole("button", { name: "Đã đọc và sẵn sàng thực hành" }).click();
  await page.getByRole("button", { name: /Đổi chỗ hai số hạng/ }).click();
  await page.getByRole("button", { name: "Đã đọc và sẵn sàng thực hành" }).click();
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Đến lượt em thử" })).toBeVisible();
}
async function noOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
}
test("complete guided learning, pin randomized questions, use fallback tutor and review real result UI in both themes", async ({ page, context }) => {
  let releaseTutor!: () => void;
  const tutorGate = new Promise<void>(resolve => { releaseTutor = resolve; });
  await setup(context, tutorGate); const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await open(page);
  await expect(page.getByRole("button", { name: "Tiếp tục", exact: true })).toBeDisabled();
  await expect(page.getByText("Bản xem trước · chưa phát hành")).toBeVisible();
  await goToPractice(page);
  await expect(page.getByRole("textbox", { name: "Biến thể đã lưu: tính 12 + 8" })).toBeVisible();
  await page.getByRole("button", { name: "Gợi ý từng bước" }).click();
  await expect(page.getByText("Tách 8 thành 5 + 3 rồi cộng lần lượt.")).toBeVisible();
  await page.getByRole("textbox", { name: "Biến thể đã lưu: tính 12 + 8" }).fill("20");
  await expect(page.getByText("Đã đồng bộ", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Trợ lý học tập" }).click();
  const drawer = page.getByRole("dialog");
  const content = drawer.getByRole("region", { name: "Nội dung trợ lý học tập" });
  await expect(content).toHaveAttribute("aria-busy", "false");
  try {
    const requested = page.waitForRequest(request => request.method() === "POST" && new URL(request.url()).pathname.endsWith("/tutor"));
    const replied = page.waitForResponse(response => response.request().method() === "POST" && new URL(response.url()).pathname.endsWith("/tutor"));
    await drawer.getByRole("button", { name: "Giải thích dễ hơn" }).click();
    expect((await requested).postDataJSON().action).toBe("explain");
    await expect(content).toHaveAttribute("aria-busy", "true");
    await expect(drawer.getByRole("button", { name: "Giải thích dễ hơn" })).toBeDisabled();
    releaseTutor();
    const response = await replied;
    expect(response.status()).toBe(200);
    const reply = (await response.json()).data;
    expect(reply.source).toBe("fallback");
    await expect(drawer.getByText(reply.text, { exact: true })).toBeVisible();
  } finally { releaseTutor(); }
  await expect(drawer.getByText("Hướng dẫn có sẵn", { exact: true })).toBeVisible();
  await drawer.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(drawer).toBeHidden();
  for (const theme of ["dark", "light"]) {
    await page.getByRole("button", { name: "Toggle Theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme); await noOverflow(page);
    await page.screenshot({ path: test.info().outputPath(`learning-practice-${theme}.png`), fullPage: true });
  }
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(page.getByRole("button", { name: "Gợi ý từng bước" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Nhìn lại bài làm" })).toBeDisabled();
  await page.getByRole("radio", { name: /Kết quả 22/ }).check();
  await page.getByRole("button", { name: "Nhìn lại bài làm" }).click();
  await page.getByRole("button", { name: "Nộp bài và xem kết quả" }).click();
  await expect(page.getByRole("heading", { name: "Mỗi lần học là một bước tiến" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "100 / 100" })).toBeVisible();
  await expect(page.getByText("Ước lượng tạm thời", { exact: true })).toBeVisible();
  await page.reload(); await expect(page.getByRole("heading", { name: "100 / 100" })).toBeVisible();
  await noOverflow(page); expect(errors).toEqual([]);
});
test("complete a learning session using keyboard controls", async ({ page, context }) => {
  const server = await setup(context);
  const activate = async (name: string | RegExp) => {
    const button = page.getByRole("button", { name, exact: typeof name === "string" });
    await button.focus(); await expect(button).toBeFocused(); await page.keyboard.press("Enter");
  };
  await open(page);

  const warmup = page.getByRole("radio", { name: /Số 2/ });
  await warmup.focus(); await page.keyboard.press("Space"); await expect(warmup).toBeChecked();
  await activate("Tiếp tục");
  const lessonHeading = page.getByRole("heading", { name: "Cùng khám phá bài học" });
  await expect(lessonHeading).toBeVisible(); await expect(lessonHeading).toBeFocused();
  expect(await lessonHeading.evaluate(element => getComputedStyle(element).outlineStyle)).not.toBe("none");

  const explanation = page.locator(`[aria-labelledby="block-${unit.blocks[0].id}"]`);
  const readButton = explanation.getByRole("button", { name: "Đã đọc và sẵn sàng thực hành", exact: true });
  await readButton.focus(); await page.keyboard.press("Enter"); await expect(explanation).toHaveClass(/is-complete/);
  const flashcards = page.locator(`[aria-labelledby="block-${unit.blocks[1].id}"]`);
  const flip = flashcards.getByRole("button", { name: /Lật để xem giải thích/ });
  await flip.focus(); await page.keyboard.press("Space");
  const markCardsRead = flashcards.getByRole("button", { name: "Đã đọc và sẵn sàng thực hành", exact: true });
  await markCardsRead.focus(); await page.keyboard.press("Enter"); await expect(flashcards).toHaveClass(/is-complete/);
  await activate("Tiếp tục");

  const practice = page.getByRole("textbox", { name: "Tính 12 + 8" });
  await practice.focus(); await page.keyboard.type("20");
  await expect.poll(() => server.writeCount()).toBeGreaterThan(0);
  await expect(page.getByText("Đã đồng bộ", { exact: true })).toBeVisible();
  await expect(practice).toBeFocused();
  await activate("Tiếp tục");
  const exit = page.getByRole("radio", { name: /Kết quả 22/ });
  await exit.focus(); await page.keyboard.press("Space"); await expect(exit).toBeChecked();
  await activate("Nhìn lại bài làm"); await activate("Nộp bài và xem kết quả");
  await expect(page.getByRole("heading", { name: "100 / 100" })).toBeVisible();
});
test("lost response is retried with same event, offline draft survives reload and conflict blocks further writes", async ({ page, context }) => {
  const server = await setup(context); await open(page); await goToPractice(page);
  server.failNextResponse();
  await page.getByRole("textbox", { name: "Biến thể đã lưu: tính 12 + 8" }).fill("20");
  await expect(page.getByText(/Chưa thể lưu lên hệ thống/)).toBeVisible();
  const before = server.writeCount();
  await page.getByRole("button", { name: "Đồng bộ lại", exact: true }).click();
  await expect(page.getByText("Đã đồng bộ", { exact: true })).toBeVisible(); expect(server.writeCount()).toBe(before);
  await context.setOffline(true);
  await page.getByRole("textbox", { name: "Biến thể đã lưu: tính 12 + 8" }).fill("21");
  await expect(page.getByText("Đang ngoại tuyến", { exact: true })).toBeVisible();
  await context.setOffline(false);
  await expect.poll(() => server.current()?.responses.find(response => response.question_id === questions[1].id)?.response).toBe("21");
  await page.reload(); await expect(page.getByRole("textbox", { name: "Biến thể đã lưu: tính 12 + 8" })).toHaveValue("21");
  server.conflictNextResponse(); await page.getByRole("textbox", { name: "Biến thể đã lưu: tính 12 + 8" }).fill("22");
  await expect(page.getByText("Có thay đổi từ thiết bị hoặc tab khác")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Biến thể đã lưu: tính 12 + 8" })).toBeDisabled();
  server.allowResponses(); await page.getByRole("button", { name: "Tải trạng thái mới" }).click();
  await expect(page.getByRole("textbox", { name: "Biến thể đã lưu: tính 12 + 8" })).toHaveValue("21");
});
test("second tab cannot overwrite an active learning session", async ({ page, context }) => {
  await setup(context); await open(page); await goToPractice(page);
  const second = await context.newPage(); await second.goto(`/student/tasks/${taskId}/learn`);
  await expect(second.getByText("Phiên đang mở trong một tab khác")).toBeVisible();
  await expect(second.getByRole("textbox", { name: "Biến thể đã lưu: tính 12 + 8" })).toBeDisabled();
  await page.close(); await second.getByRole("button", { name: "Tiếp tục tại đây" }).click();
  await expect(second.getByRole("textbox", { name: "Biến thể đã lưu: tính 12 + 8" })).toBeEnabled();
});

test("submit two consecutive attempts without reloading; a lost submit response reuses its event", async ({ page, context }) => {
  const server = await setup(context);
  await open(page);
  for (let round = 0; round < 2; round++) {
    await goToPractice(page);
    await page.getByRole("textbox", { name: "Biến thể đã lưu: tính 12 + 8" }).fill("20");
    // Autosave can start while WebKit is dispatching the navigation click.
    // Finish the write before clicking a button that is locked during saving.
    await expect(page.getByText("Đã đồng bộ", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Em đã hiểu đến đâu?" })).toBeVisible();
    await page.getByRole("radio", { name: /Kết quả 22/ }).check();
    await expect(page.getByText("Đã đồng bộ", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Nhìn lại bài làm" }).click();
    if (round === 1) server.failNextSubmit();
    await page.getByRole("button", { name: "Nộp bài và xem kết quả" }).click();
    if (round === 1) {
      await expect(page.getByText(/Chưa thể lưu lên hệ thống/)).toBeVisible();
      expect(server.submissionCount()).toBe(2);
      await page.getByRole("button", { name: "Nộp bài và xem kết quả" }).click();
    }
    await expect(page.getByRole("heading", { name: "100 / 100" })).toBeVisible();
    if (round === 0) {
      await page.getByRole("button", { name: "Luyện lại", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Một chút khởi động" })).toBeVisible();
    }
  }
  expect(server.submissionCount()).toBe(2);
});

test("heartbeat estimates active foreground time and stops during idle and background", async ({ page, context }) => {
  // Control foreground signals together with the fake clock. Host window focus
  // is shared by concurrent headless WebKit processes and is not deterministic.
  await page.addInitScript(() => { Object.defineProperty(document, "hasFocus", { configurable: true, value: () => true }); });
  await page.clock.install();
  const server = await setup(context); await open(page); await page.bringToFront();
  const interact = async () => {
    const answer = page.getByRole("radio", { name: /Số 2/ });
    await expect(answer).toBeEnabled(); await answer.focus(); await page.keyboard.press("Space");
  };
  await interact();
  await expect.poll(() => server.heartbeatActive()).toBe(true);
  const advanceHeartbeat = async () => {
    const response = page.waitForResponse(value => value.url().endsWith("/heartbeat") && value.request().method() === "POST");
    await page.clock.runFor(30_000);
    await (await response).finished();
    // Let the XHR continuation release the in-flight pulse before advancing
    // another 30 seconds. A fast fake-clock jump must not outrun real I/O.
    await page.evaluate(() => Promise.resolve());
  };
  for (let i = 1; i <= 10; i++) {
    await advanceHeartbeat();
    // Wire values are whole seconds; the first interval can precede the first
    // foreground event by a subsecond while the start response is settling.
    await expect.poll(() => server.interactionSeconds()).toBeGreaterThanOrEqual(i * 30 - 1);
    // Autosave temporarily disables/blurs the answer control. Refocus before
    // Space so Firefox does not scroll the whole document during the idle case.
    if (i % 2 === 0) await interact();
  }
  for (let i = 0; i < 4 && server.heartbeatActive(); i++) await advanceHeartbeat();
  expect(server.heartbeatActive()).toBe(false);
  await expect.poll(() => server.interactionSeconds()).toBeLessThanOrEqual(391);
  const idleSeconds = server.interactionSeconds(); await page.clock.runFor(120_000); expect(server.interactionSeconds()).toBe(idleSeconds);
  await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); document.dispatchEvent(new Event("visibilitychange")); });
  await page.keyboard.press("Tab"); await page.clock.runFor(60_000); expect(server.interactionSeconds()).toBe(idleSeconds);
  await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" }); document.dispatchEvent(new Event("visibilitychange")); });
  await expect.poll(() => server.heartbeatActive()).toBe(true);
  await advanceHeartbeat(); await expect.poll(() => server.interactionSeconds()).toBeGreaterThan(idleSeconds);
  await page.evaluate(() => { Object.defineProperty(document, "hasFocus", { configurable: true, value: () => false }); window.dispatchEvent(new Event("blur")); });
  await expect.poll(() => server.heartbeatActive()).toBe(false);
  const unfocusedSeconds = server.interactionSeconds();
  await page.clock.runFor(120_000); expect(server.interactionSeconds()).toBe(unfocusedSeconds);
  await page.evaluate(() => { Object.defineProperty(document, "hasFocus", { configurable: true, value: () => true }); window.dispatchEvent(new Event("focus")); });
  await expect.poll(() => server.heartbeatActive()).toBe(true);
  await advanceHeartbeat(); await expect.poll(() => server.interactionSeconds()).toBeGreaterThan(unfocusedSeconds);
});
