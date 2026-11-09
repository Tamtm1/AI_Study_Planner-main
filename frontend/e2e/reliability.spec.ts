import { expect, test } from "@playwright/test";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

test("session moves, interactive lesson entry, multiple tabs and parent password recovery", async ({ page, browser }) => {
  const api = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000";
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `reliability-${suffix}@example.com`;
  const registered = await page.request.post(`${api}/api/v1/auth/register`, { data: { email, full_name: "Phụ huynh kiểm thử", role: "parent", password: "Test1234!" } });
  expect(registered.status()).toBe(201);
  const headers = { Authorization: `Bearer ${(await registered.json()).data.access_token}` };
  const call = async (method: "get" | "post", path: string, data?: object, status = 200) => {
    const response = await page.request[method](`${api}/api/v1${path}`, { headers, data });
    expect(response.status(), `${method} ${path}`).toBe(status);
    return (await response.json()).data;
  };
  const child = await call("post", "/students", { full_name: "Học sinh kiểm thử", grade: 6 }, 201);
  const base = `/students/${child.id}`;
  const math = (await call("get", "/subjects?grade=6")).find((subject: { code: string }) => subject.code === "MATH");
  await call("post", `${base}/subjects`, { subject_id: math.id, strength_level: 2, target_level: 4 }, 201);
  await call("post", `${base}/availability`, { weekday: 0, start_time: "18:00", end_time: "21:00" }, 201);
  await call("post", `${base}/goals`, { title: "Học một giờ mỗi tuần", weekly_hours_target: 1 }, 201);
  await call("post", `${base}/account`, { email: `child-${suffix}@example.com`, password: "Test1234!" }, 201);
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const week = new Date(now.getTime() + ((8 - now.getUTCDay()) % 7 || 7) * 86_400_000).toISOString().slice(0, 10);
  const plan = await call("post", `${base}/plans/generate`, { week_start: week }, 201) as {
    tasks: Array<{ id: string; learning_unit_version_id?: string | null }>;
  };
  const interactiveTask = plan.tasks.find(task => task.learning_unit_version_id);
  expect(interactiveTask, "Learning Engine plan must contain an interactive task").toBeTruthy();

  await page.goto(`/parent/students/${child.id}/setup?tab=preview&week=${week}`);
  await page.getByRole("button", { name: "Dời phiên", exact: true }).first().click();
  const move = page.getByRole("dialog", { name: "Dời phiên học" });
  await expect(page.locator(".ant-modal-wrap").filter({ has: move })).toHaveAttribute("aria-busy", "false");
  const newTime = move.getByLabel("Giờ bắt đầu mới");
  await newTime.fill("20:00");
  await expect(newTime).toHaveValue("20:00");
  await newTime.blur();
  const [moved] = await Promise.all([
    page.waitForResponse(response => response.request().method() === "POST" && new URL(response.url()).pathname.endsWith("/reschedule")),
    move.getByRole("button", { name: "Lưu giờ mới" }).click(),
  ]);
  expect(moved.status()).toBe(200);
  await expect(move).toBeHidden();
  await expect(page.locator(".session-card-time").filter({ hasText: "20:00" })).toBeVisible();

  const studentContext = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
  const studentPage = await studentContext.newPage();
  await studentPage.goto(`${process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173"}/login`);
  await studentPage.getByLabel("Địa chỉ Email").fill(`child-${suffix}@example.com`);
  await studentPage.getByLabel("Mật khẩu", { exact: true }).fill("Test1234!");
  await studentPage.getByRole("button", { name: "Đăng Nhập Ngay" }).click();
  await expect(studentPage).toHaveURL(/\/student\/dashboard$/);
  await studentPage.goto(`${process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173"}/student/tasks?week=${week}`);
  await studentPage.locator(`#task-${interactiveTask!.id}`).getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await expect(studentPage).toHaveURL(new RegExp(`/student/tasks/${interactiveTask!.id}/learn$`));
  await expect(studentPage.getByRole("heading", { level: 1 })).toBeVisible();
  await studentPage.getByRole("button", { name: "Lịch học", exact: true }).click();
  await expect(studentPage).toHaveURL(/\/student\/tasks$/);
  await studentContext.close();

  let refreshRequests = 0;
  await page.route("**/api/v1/auth/refresh", async route => {
    refreshRequests++;
    if (refreshRequests === 1) await route.abort("connectionfailed");
    else await route.continue();
  });
  const secondTab = await page.context().newPage();
  await Promise.all([page.reload(), secondTab.goto("/parent/profile")]);
  await expect(page).toHaveURL(/\/parent\/students\//);
  await expect(page.getByRole("heading", { name: "Thiết lập kế hoạch cho Học sinh kiểm thử", exact: true })).toBeVisible();
  await expect(secondTab.getByRole("heading", { name: "Hồ sơ tài khoản" })).toBeVisible();
  expect(refreshRequests).toBe(2);
  await secondTab.getByLabel("Mật khẩu hiện tại", { exact: true }).fill("Test1234!");
  await secondTab.getByLabel("Mật khẩu mới", { exact: true }).fill("Changed1234!");
  await secondTab.getByLabel("Nhập lại mật khẩu mới", { exact: true }).fill("Changed1234!");
  await secondTab.getByRole("button", { name: "Đổi mật khẩu", exact: true }).click();
  await expect(secondTab).toHaveURL(/\/login$/);
  await expect(page).toHaveURL(/\/login$/);
  expect((await page.request.get(`${api}/api/v1/auth/me`, { headers })).status()).toBe(401);
  await secondTab.close();

  await page.getByRole("link", { name: "Quên mật khẩu?" }).click();
  await expect(page.getByRole("heading", { name: "Quên mật khẩu", exact: true })).toBeVisible();
  await page.getByLabel("Địa chỉ Email").fill(email);
  await page.getByRole("button", { name: "Gửi liên kết đặt lại" }).click();
  await expect(page.getByText("Đã tiếp nhận yêu cầu", { exact: true })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("forgot-password.png"), fullPage: true });
  const outbox = process.env.E2E_OUTBOX_DIR ?? resolve("../backend/.local/mail-outbox");
  let token = "";
  await expect.poll(() => {
    if (!existsSync(outbox)) return false;
    for (const file of readdirSync(outbox).filter(name => name.endsWith(".eml"))) {
      const mail = readFileSync(resolve(outbox, file), "utf8").replace(/\r\n/g, "\n");
      const separator = mail.indexOf("\n\n");
      const header = mail.slice(0, separator);
      const content = mail.slice(separator + 2);
      const body = /Content-Transfer-Encoding: base64/i.test(header) ? Buffer.from(content, "base64").toString("utf8")
        : content.replace(/=\n/g, "").replace(/=3D/g, "=");
      if (header.includes(`To: ${email}`)) token = body.match(/#token=([A-Za-z0-9_-]+)/)?.[1] ?? "";
    }
    return token.length >= 32;
  }).toBe(true);
  await page.goto(`/reset-password#token=${token}`);
  await expect(page).toHaveURL(/\/reset-password$/);
  await page.getByLabel("Mật khẩu mới", { exact: true }).fill("Recovered1234!");
  await page.getByLabel("Nhập lại mật khẩu", { exact: true }).fill("Recovered1234!");
  await page.getByRole("button", { name: "Lưu mật khẩu mới" }).click();
  await expect(page.getByText("Đã đặt lại mật khẩu", { exact: true })).toBeVisible();
  expect((await page.request.post(`${api}/api/v1/auth/reset-password`, { data: { token, new_password: "Repeated1234!" } })).status()).toBe(400);
  expect((await page.request.post(`${api}/api/v1/auth/login`, { data: { email, password: "Changed1234!" } })).status()).toBe(401);
  await page.getByRole("link", { name: "Đăng nhập", exact: true }).click();
  await page.getByLabel("Địa chỉ Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Recovered1234!");
  await page.getByRole("button", { name: "Đăng Nhập Ngay" }).click();
  await expect(page).toHaveURL(/\/parent\/dashboard$/);
});
