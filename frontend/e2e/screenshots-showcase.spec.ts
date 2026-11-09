import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { randomUUID } from "node:crypto";

async function capture(page: Page, info: TestInfo, name: string) {
  await expect(page.getByRole("heading", { name: /404|Không tìm thấy trang/ })).toHaveCount(0);
  await expect(page.getByRole("status", { name: "Đang tải dữ liệu" })).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  for (const mode of ["light", "dark"]) {
    if (await page.locator("html").getAttribute("data-theme") !== mode) {
      const toggle = page.getByRole("button", { name: "Toggle Theme" });
      if (await toggle.count()) await toggle.click();
      else await page.evaluate(m => { localStorage.setItem("app_theme", m); document.documentElement.setAttribute("data-theme", m); }, mode);
    }
    await expect(page.locator("html")).toHaveAttribute("data-theme", mode);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), { message: `${name}: horizontal overflow` }).toBeTruthy();
    await page.screenshot({ path: info.outputPath(`showcase-${name}-${mode}.png`), fullPage: true, scale: "css", animations: "disabled" });
  }
}
async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Địa chỉ Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Test1234!");
  await page.getByRole("button", { name: "Đăng Nhập Ngay" }).click();
  await expect(page).toHaveURL(/\/(parent|student)\/dashboard$/);
}

test("showcase uses supported routes and verified API data in both themes", async ({ page, browser, request }, info) => {
  const api = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000";
  const suffix = randomUUID(), parentEmail = `showcase-parent-${suffix}@example.com`, studentEmail = `showcase-child-${suffix}@example.com`;
  for (const [path, title] of [["/login", "Đăng nhập"], ["/register", "Tạo tài khoản phụ huynh"], ["/forgot-password", "Quên mật khẩu"]]) {
    await page.goto(path); await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await capture(page, info, path.slice(1));
  }
  const registration = await request.post(`${api}/api/v1/auth/register`, { data: { full_name: "Phụ huynh Showcase", email: parentEmail, password: "Test1234!", role: "parent" } });
  expect(registration.status()).toBe(201);
  const headers = { Authorization: `Bearer ${(await registration.json()).data.access_token}` };
  const call = async (method: "get" | "post", path: string, data?: object, expected = 200) => {
    const response = await request[method](`${api}/api/v1${path}`, { headers, data });
    expect(response.status(), `${method} ${path}: ${await response.text()}`).toBe(expected);
    return (await response.json()).data;
  };
  const child = await call("post", "/students", { full_name: "Học sinh Showcase", grade: 6, school_name: "THCS kiểm thử" }, 201);
  const base = `/students/${child.id}`;
  const subjects = await call("get", "/subjects?grade=6") as Array<{ id: string; code: string }>;
  const selected = subjects.filter(s => ["MATH", "SCIENCE", "LITERATURE"].includes(s.code));
  expect(selected).toHaveLength(3);
  for (const subject of selected) await call("post", `${base}/subjects`, { subject_id: subject.id, strength_level: 3 }, 201);
  await call("post", `${base}/account`, { email: studentEmail, password: "Test1234!" }, 201);
  const account = await call("get", `${base}/account`); expect(account.email).toBe(studentEmail);
  await call("post", `${base}/school-schedule`, { weekday: 0, start_time: "07:00", end_time: "11:00", subject_name: "Toán", subject_id: selected[0].id }, 201);
  await call("post", `${base}/availability`, { weekday: 0, start_time: "18:00", end_time: "19:30" }, 201);
  await call("post", `${base}/goals`, { title: "Học đều theo mục tiêu", weekly_hours_target: 1, priority: "medium" }, 201);
  expect(await call("get", `${base}/availability`)).toHaveLength(1);
  const local = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const week = new Date(local.getTime() + ((8 - local.getUTCDay()) % 7 || 7) * 86400000).toISOString().slice(0, 10);
  const preview = await call("get", `${base}/plans/preview?week_start=${week}`);
  const plan = await call("post", `${base}/plans/generate`, { week_start: week }, 201);
  expect(plan.tasks.length).toBeGreaterThan(0);
  expect(plan.total_minutes).toBe(preview.total_minutes);
  expect((await call("get", `${base}/plans/current?week_start=${week}`)).id).toBe(plan.id);
  await login(page, parentEmail);
  await expect(page.getByRole("heading", { name: "Tổng quan học tập", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: child.full_name, exact: true })).toBeVisible();
  await capture(page, info, "parent-dashboard");
  for (const [path, heading] of [["/parent/timetable", "Lịch học và thời gian rảnh"], ["/parent/goals", "Mục tiêu học tập"], [`/parent/monitor?student=${child.id}&week=${week}`, "Báo cáo học tập"], ["/parent/profile", "Hồ sơ tài khoản"]]) {
    await page.goto(path); await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(path.split("?")[0]+"(?:\\?|$)"));
    await capture(page, info, path.split("?")[0].replaceAll("/", "-"));
  }
  for (const tab of ["subjects", "goals", "schedule", "settings", "preview"]) {
    await page.goto(`/parent/students/${child.id}/setup?tab=${tab}&week=${week}`);
    await expect(page.getByRole("heading", { level: 1, name: `Thiết lập kế hoạch cho ${child.full_name}`, exact: true })).toBeVisible();
    if (tab === "preview") await expect(page.getByText(plan.tasks[0].topic_title, { exact: false }).first()).toBeVisible();
    await capture(page, info, `parent-setup-${tab}`);
  }
  const context = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
  try {
    const student = await context.newPage(); await login(student, studentEmail);
    await expect(student.getByRole("heading", { level: 1, name: `Xin chào, ${child.full_name} 👋` })).toBeVisible();
    await expect(student.getByTestId("next-session-summary")).toContainText(plan.tasks[0].topic_title);
    await capture(student, info, "student-dashboard");
    for (const [path, heading] of [[`/student/tasks?week=${week}`, "Phiên học"], [`/student/study-plan?week=${week}`, "Kế hoạch học tập"], [`/student/calendar?week=${week}`, "Lịch học tuần"], ["/student/curriculum", "Chương trình học"], ["/student/profile", "Hồ sơ tài khoản"]]) {
      await student.goto(path); await expect(student.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
      if (path.includes("tasks?") || path.includes("study-plan?")) await expect(student.getByText(plan.tasks[0].topic_title, { exact: false }).first()).toBeVisible();
      await capture(student, info, path.split("?")[0].replaceAll("/", "-"));
    }
  } finally { await context.close(); }
});
