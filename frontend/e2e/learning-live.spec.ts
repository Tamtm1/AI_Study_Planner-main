import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

test.skip(process.env.E2E_LIVE_LEARNING !== "true", "Requires a seeded isolated local Learning Engine stack.");
test.use({ actionTimeout: 25_000 });
type Question = { id: string; type: string; stage: string; prompt: string; options: Array<{ id: string; text: string }> };
type AuthoredQuestion = Question & { answer: string | number | string[]; template?: { variants: Array<{ presentation: { prompt?: string }; answer_key: { answer?: string | number | string[] } }> } | null };
const pack = JSON.parse(readFileSync(new URL("../../document/learning-content/packs/local-v2.json", import.meta.url), "utf8")) as { units: Array<{ id: string; code: string; title: string; questions: AuthoredQuestion[] }> };
const authored = pack.units.find(unit => unit.code === "MATH6.SETS")!;
async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true, scale: "css", animations: "disabled" });
}
async function login(page: Page, email: string, password: string) {
  await page.goto("/login"); await page.getByLabel("Địa chỉ Email").fill(email); await page.getByLabel("Mật khẩu", { exact: true }).fill(password); await page.getByRole("button", { name: "Đăng Nhập Ngay" }).click(); await expect(page).toHaveURL(/\/(parent|student)\/dashboard$/);
}
async function answerStage(page: Page, questions: Question[], stage: string) {
  for (const question of questions.filter(item => item.stage === stage)) {
    const original = authored.questions.find(item => item.id === question.id)!;
    const variant = original.template?.variants.find(item => item.presentation.prompt === question.prompt);
    const answer = variant?.answer_key.answer ?? original.answer;
    const card = page.locator(`[aria-labelledby="question-${question.id}"]`).first();
    if (question.type === "single_choice") await card.locator(`input[value="${String(answer)}"]`).check();
    else if (question.type === "multi_choice") { for (const value of answer as string[]) await card.locator(`input[value="${value}"]`).check(); }
    else await card.getByRole("textbox").fill(String(answer));
  }
}

test("real parent setup to student learning submission, evidence report, and preview content availability", async ({ page, browser, request }) => {
  test.setTimeout(180_000);
  const api = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000";
  const suffix = randomUUID().slice(0, 8), password = "Learning-flow-123!";
  const parentEmail = `learning-parent-${suffix}@example.com`, studentEmail = `learning-student-${suffix}@example.com`;
  const registered = await request.post(`${api}/api/v1/auth/register`, { data: { full_name: "Phụ huynh kiểm thử Learning", email: parentEmail, password, role: "parent" } });
  expect(registered.status()).toBe(201); const parentHeaders = { Authorization: `Bearer ${(await registered.json()).data.access_token}` };
  const call = async (method: "get" | "post" | "delete", path: string, data?: object, status = 200) => {
    const response = await request[method](`${api}/api/v1${path}`, { headers: parentHeaders, data }); expect(response.status(), `${method} ${path}: ${await response.text()}`).toBe(status); return (await response.json()).data;
  };
  const child = await call("post", "/students", { full_name: "Học sinh kiểm thử Learning", grade: 6 }, 201);
  const studentContext = await browser.newContext({ baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173", viewport: page.viewportSize() ?? undefined });
  try {
    const subjects = await call("get", "/subjects?grade=6"); const math = subjects.find((subject: { code: string }) => subject.code === "MATH");
    await call("post", `/students/${child.id}/subjects`, { subject_id: math.id, strength_level: 3, target_level: 4 }, 201);
    for (let weekday = 0; weekday < 7; weekday++) await call("post", `/students/${child.id}/availability`, { weekday, start_time: "19:00", end_time: "21:00" }, 201);
    await call("post", `/students/${child.id}/goals`, { title: "Hiểu tập hợp và thực hành từ bài làm", priority: "medium", weekly_hours_target: 1 }, 201);
    await call("post", `/students/${child.id}/account`, { email: studentEmail, password }, 201);
    const now = new Date(Date.now() + 7 * 60 * 60 * 1000), monday = new Date(now.getTime() + ((8 - now.getUTCDay()) % 7 || 7) * 86_400_000).toISOString().slice(0, 10);
    const plan = await call("post", `/students/${child.id}/plans/generate`, { week_start: monday }, 201);
    const task = plan.tasks.find((item: { learning_unit_id?: string }) => item.learning_unit_id === authored.id);
    expect(task, "Planner starts the Math6 prerequisite chain with the first unit").toBeTruthy();
    const student = await studentContext.newPage(); const errors: string[] = []; student.on("pageerror", error => errors.push(error.message));
    await login(student, studentEmail, password);
    const studentLogin = await student.request.post(`${api}/api/v1/auth/login`, { data: { email: studentEmail, password } });
    expect(studentLogin.status()).toBe(200); const studentHeaders = { Authorization: `Bearer ${(await studentLogin.json()).data.access_token}` };
    await student.goto(`/student/tasks?week=${monday}`); await expect(student.locator(".learning-agenda")).toBeVisible(); await expect(student.locator(".learning-agenda")).toContainText(authored.title);
    await capture(student, "agenda-light");
    await student.locator(`#task-${task.id}`).getByRole("button", { name: "Bắt đầu" }).click(); await expect(student).toHaveURL(new RegExp(`/student/tasks/${task.id}/learn$`));
    await expect(student.getByRole("heading", { name: authored.title, level: 1 })).toBeVisible();
    await student.getByRole("button", { name: "Bắt đầu học", exact: true }).click();
    await expect(student.getByRole("heading", { name: "Một chút khởi động", level: 1 })).toBeVisible();
    const sessionResponse = await student.request.get(`${api}/api/v1/study-tasks/${task.id}/learning-session`, { headers: studentHeaders });
    expect(sessionResponse.status()).toBe(200); const session = (await sessionResponse.json()).data;
    expect(JSON.stringify(session)).not.toMatch(/answer_key|correct_option|accepted_answers|grading_json/);
    await answerStage(student, session.questions, "warmup"); await student.getByRole("button", { name: "Tiếp tục", exact: true }).click();
    for (const block of session.unit.blocks) {
      const article = student.locator(`[aria-labelledby="block-${block.id}"]`);
      await article.getByRole("button", { name: "Đã đọc và sẵn sàng thực hành", exact: true }).click();
      await expect(article).toHaveClass(/is-complete/);
    }
    await student.getByRole("button", { name: "Tiếp tục", exact: true }).click();
    await answerStage(student, session.questions, "practice"); await student.getByRole("button", { name: "Tiếp tục", exact: true }).click();
    await answerStage(student, session.questions, "exit"); await student.getByRole("button", { name: "Nhìn lại bài làm", exact: true }).click();
    await student.getByRole("button", { name: "Nộp bài và xem kết quả", exact: true }).click();
    await expect(student.getByRole("heading", { name: "100 / 100" })).toBeVisible(); await expect(student.getByText("Ước lượng tạm thời", { exact: true })).toBeVisible();
    await student.reload(); await expect(student.getByRole("heading", { name: "100 / 100" })).toBeVisible();
    for (const theme of ["dark", "light"]) {
      const current = await student.locator("html").getAttribute("data-theme"); if (current !== theme) await student.getByRole("button", { name: "Toggle Theme" }).click();
      await expect.poll(() => student.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy(); await capture(student, `result-${theme}`);
    }
    await student.goto("/student/curriculum"); await expect(student.locator(".learning-catalog-summary")).toContainText("bản xem trước");
    await student.locator(".curriculum-collapse").getByText("Toán", { exact: true }).click(); await expect(student.locator(".curriculum-learning-units").first()).toBeVisible();
    const evidenceMonday = new Date(now.getTime() - ((now.getUTCDay() + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
    await login(page, parentEmail, password); await page.goto(`/parent/monitor?student=${child.id}&week=${evidenceMonday}`);
    await expect(page.locator(".learning-report-card")).toContainText("100/100");
    for (const theme of ["dark", "light"]) {
      if (await page.locator("html").getAttribute("data-theme") !== theme) await page.getByRole("button", { name: "Toggle Theme" }).click();
      await capture(page, `parent-report-${theme}`);
    }
    await page.getByRole("button", { name: "Xem bài làm", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Bài làm và bằng chứng học tập" })).toContainText("Kết quả kiểm tra: 100/100");
    expect(errors).toEqual([]);
  } finally { await studentContext.close(); await call("delete", `/students/${child.id}`); }
});
