import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

test.skip(process.env.E2E_LIVE_LEARNING !== "true", "Requires the isolated seeded Learning Engine stack.");
const pack = JSON.parse(readFileSync(new URL("../../document/learning-content/packs/local-v2.json", import.meta.url), "utf8"));
type Question = { id: string; type: string; stage: string; prompt: string };

async function login(page: Page, email: string) {
  await page.goto("/login"); await page.getByLabel("Địa chỉ Email").fill(email); await page.getByLabel("Mật khẩu", { exact: true }).fill("Test1234!");
  await page.getByRole("button", { name: "Đăng Nhập Ngay" }).click(); await expect(page).toHaveURL(/\/(parent|student)\/dashboard$/);
}

test("parent requests revision, child submits a new attempt and parent completes the rubric review", async ({ page, browser, request }, info) => {
  const api = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000", suffix = randomUUID();
  const parentEmail = `review-parent-${suffix}@example.com`, studentEmail = `review-child-${suffix}@example.com`;
  const reg = await request.post(`${api}/api/v1/auth/register`, { data: { full_name: "Phụ huynh kiểm thử rubric", email: parentEmail, password: "Test1234!", role: "parent" } });
  expect(reg.status()).toBe(201); const parentHeaders = { Authorization: `Bearer ${(await reg.json()).data.access_token}` };
  const call = async (method: "get" | "post", path: string, data?: object, expected = 200, headers = parentHeaders) => {
    const response = await request[method](`${api}/api/v1${path}`, { headers, data });
    expect(response.status(), `${path}: ${await response.text()}`).toBe(expected); return (await response.json()).data;
  };
  const child = await call("post", "/students", { full_name: "Học sinh kiểm thử rubric", grade: 6 }, 201), base = `/students/${child.id}`;
  const subjects = await call("get", "/subjects?grade=6");
  await call("post", `${base}/subjects`, { subject_id: subjects.find((s: { code: string }) => s.code === "CIVIC_EDUCATION").id }, 201);
  for (let weekday = 0; weekday < 7; weekday++) await call("post", `${base}/availability`, { weekday, start_time: "19:00", end_time: "21:00" }, 201);
  await call("post", `${base}/goals`, { title: "Luyện giải thích theo tiêu chí", weekly_hours_target: 1, priority: "medium" }, 201);
  await call("post", `${base}/account`, { email: studentEmail, password: "Test1234!" }, 201);
  const plan = await call("post", `${base}/plans/generate`, { week_start: "2030-01-07" }, 201);
  const task = plan.tasks.find((task: { learning_unit_id: string }) => pack.units.find((u: { id: string }) => u.id === task.learning_unit_id).questions.some((q: { stage: string; type: string }) => q.stage === "exit" && q.type === "short_answer"));
  expect(task).toBeTruthy(); const authored = pack.units.find((u: { id: string }) => u.id === task.learning_unit_id);
  const studentLogin = await call("post", "/auth/login", { email: studentEmail, password: "Test1234!" });
  const studentHeaders = { Authorization: `Bearer ${studentLogin.access_token}` };
  const context = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
  try {
    const student = await context.newPage(); await login(student, studentEmail); await login(page, parentEmail);
    await student.goto(`/student/tasks/${task.id}/learn`);
    const complete = async (retry = false) => {
      await student.getByRole("button", { name: retry ? "Luyện lại" : "Bắt đầu học", exact: true }).click();
      await expect(student.getByRole("heading", { name: "Một chút khởi động" })).toBeVisible();
      const session = await call("get", `/study-tasks/${task.id}/learning-session`, undefined, 200, studentHeaders);
      const answerStage = async (stage: string) => {
        for (const q of session.questions.filter((q: Question) => q.stage === stage)) {
          const original = authored.questions.find((item: { id: string }) => item.id === q.id);
          const variant = original.template?.variants.find((v: { presentation: { prompt: string } }) => v.presentation.prompt === q.prompt);
          const answer = variant?.answer_key.answer ?? original.answer;
          const card = student.locator(`[aria-labelledby="question-${q.id}"]`);
          if (q.type === "single_choice") await card.locator(`input[value="${String(answer)}"]`).check();
          else await card.getByRole("textbox").fill(q.type === "short_answer" ? "Em nêu một hành động cụ thể, giải thích căn cứ trong bài và tự kiểm tra lại cách thực hiện." : String(answer));
        }
      };
      await answerStage("warmup"); await student.getByRole("button", { name: "Tiếp tục", exact: true }).click();
      for (const block of session.unit.blocks) {
        const section = student.locator(`[aria-labelledby="block-${block.id}"]`);
        if (block.type === "flashcards") for (const card of await section.locator(".learning-flashcard").all()) await card.click();
        await section.getByRole("button", { name: "Đã đọc và sẵn sàng thực hành", exact: true }).click();
      }
      await student.getByRole("button", { name: "Tiếp tục", exact: true }).click(); await answerStage("practice");
      await student.getByRole("button", { name: "Tiếp tục", exact: true }).click(); await answerStage("exit");
      await student.getByRole("button", { name: "Nhìn lại bài làm" }).click(); await student.getByRole("button", { name: "Nộp bài và xem kết quả" }).click();
      await expect(student.getByRole("heading", { name: "Chờ đánh giá tự luận" })).toBeVisible();
      return session.attempt.id as string;
    };
    const first = await complete();
    await page.goto(`/parent/monitor?student=${child.id}`);
    await page.getByRole("button", { name: "Đánh giá tự luận", exact: true }).click();
    let dialog = page.getByRole("dialog", { name: "Đánh giá bài tự luận" });
    await expect(dialog.getByRole("button", { name: "Lưu đánh giá" })).toBeDisabled();
    await dialog.getByLabel("Nhận xét / hướng dẫn bổ sung").fill("Bổ sung một hành động cụ thể và giải thích vì sao phù hợp.");
    await dialog.getByRole("button", { name: "Yêu cầu luyện lại" }).click(); await expect(dialog).not.toBeVisible();
    await student.reload(); await expect(student.getByText("Người hướng dẫn đề nghị em luyện lại")).toBeVisible();
    const second = await complete(true); expect(second).not.toBe(first);
    expect((await call("get", `/learning-attempts/${first}/result`)).review_status).toBe("revision_requested");
    await page.reload();
    for (const mode of ["light", "dark"]) {
      if (await page.locator("html").getAttribute("data-theme") !== mode) await page.getByRole("button", { name: "Toggle Theme" }).click();
      await page.getByRole("button", { name: "Đánh giá tự luận", exact: true }).click();
      dialog = page.getByRole("dialog", { name: "Đánh giá bài tự luận" });
      await expect(dialog.getByText("Đánh giá của phụ huynh / người hướng dẫn", { exact: true })).toBeVisible();
      await expect(dialog).toBeInViewport();
      await expect(dialog).toHaveCSS("opacity", "1");
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
      await page.screenshot({ path: info.outputPath(`rubric-review-${mode}.png`), scale: "css", animations: "disabled" });
      if (mode === "light") await dialog.locator(".ant-modal-footer").getByRole("button", { name: "Đóng", exact: true }).click();
    }
    const details = await call("get", `/learning-attempts/${second}/review`);
    for (let i = 0; i < details.questions.length; i++) for (let j = 0; j < details.questions[i].criteria.length; j++) {
      const input = dialog.getByRole("spinbutton", { name: `Điểm tiêu chí ${j+1} câu ${i+1}` });
      await input.focus(); await input.fill(String(details.questions[i].criteria[j].max_score));
    }
    await dialog.getByLabel("Nhận xét / hướng dẫn bổ sung").fill("Đã đối chiếu bài làm với từng tiêu chí trong ca kiểm thử.");
    await dialog.getByRole("button", { name: "Lưu đánh giá" }).click(); await expect(dialog).not.toBeVisible();
    const result = await call("get", `/learning-attempts/${second}/result`);
    expect(result.review_status).toBe("completed"); expect(result.score).toBe(100); expect(result.score_source).toBe("parent-rubric-v1"); expect(result.mastery_status).toBe("provisional");
    await student.reload(); await expect(student.getByRole("heading", { name: "100 / 100" })).toBeVisible();
    await expect(student.getByText("Có đánh giá của phụ huynh / người hướng dẫn", { exact: true })).toBeVisible();
  } finally { await context.close(); }
});
