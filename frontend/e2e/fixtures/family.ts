import { expect, test as base, type APIRequestContext, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

type FamilyOptions = {
  grade?: number;
  childName?: string;
  subjectCodes?: string[];
  weekdays?: number[];
  availability?: [string, string];
  blockedTime?: [string, string];
  weeklyHoursTarget?: number;
  weakMath?: boolean;
};

async function createFamily(request: APIRequestContext, options: FamilyOptions) {
  const api = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000";
  const suffix = randomUUID(), password = "Test1234!";
  const parentEmail = `fixture-parent-${suffix}@example.com`, studentEmail = `fixture-student-${suffix}@example.com`;
  const registered = await request.post(`${api}/api/v1/auth/register`, {
    data: { full_name: "Nguyễn Thanh Hà", email: parentEmail, password, role: "parent" }, timeout: 10_000,
  });
  expect(registered.status()).toBe(201);
  const headers = { Authorization: `Bearer ${(await registered.json()).data.access_token}` };
  const call = async (method: "get" | "post" | "put" | "delete", path: string, data?: object, status = 200) => {
    const response = await request[method](`${api}/api/v1${path}`, { headers, data, timeout: 10_000 });
    expect(response.status(), `${method} ${path}`).toBe(status);
    return (await response.json()).data;
  };
  const child = await call("post", "/students", {
    full_name: options.childName ?? "Học sinh kiểm thử luồng học", grade: options.grade ?? 6,
    school_name: "Trường THCS Nguyễn Du",
  }, 201);
  const studentPath = `/students/${child.id}`;
  const plans: string[] = [];
  let selected: Array<{ id: string; code: string; name: string }> = [];
  const dispose = async () => {
    for (const id of plans) {
      const detail = await call("get", `/study-plans/${id}`);
      if (detail.status !== "archived") await call("post", `/study-plans/${id}/archive`);
    }
    await call("delete", studentPath);
  };
  try {
    const catalog = await call("get", `/subjects?grade=${options.grade ?? 6}`);
    const codes = options.subjectCodes ?? ["MATH"];
    selected = catalog.filter((subject: { code: string }) => codes.includes(subject.code));
    expect(selected).toHaveLength(codes.length);
    for (const subject of selected) await call("post", `${studentPath}/subjects`, {
      subject_id: subject.id, strength_level: 3, target_level: 4,
      is_weak_subject: !!options.weakMath && subject.code === "MATH",
    }, 201);
    const [start_time, end_time] = options.availability ?? ["18:00", "19:00"];
    for (const weekday of options.weekdays ?? [0, 1]) {
      await call("post", `${studentPath}/availability`, { weekday, start_time, end_time }, 201);
      if (options.blockedTime) await call("post", `${studentPath}/blocked-times`, {
        weekday, start_time: options.blockedTime[0], end_time: options.blockedTime[1], label: "Ăn tối cùng gia đình",
      }, 201);
    }
    if (options.weeklyHoursTarget) await call("post", `${studentPath}/goals`, {
      title: "Giữ nhịp học đều đặn mỗi tuần", description: "Củng cố kiến thức và ôn lại bài đã học.",
      priority: "medium", weekly_hours_target: options.weeklyHoursTarget,
    }, 201);
    await call("post", `${studentPath}/account`, { email: studentEmail, password }, 201);
  } catch (error) {
    await dispose();
    throw error;
  }
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const monday = new Date(now.getTime() + ((8 - now.getUTCDay()) % 7 || 7) * 86_400_000).toISOString().slice(0, 10);
  return {
    api, child, studentPath, parentEmail, studentEmail, password, monday, selected, call, dispose,
    generatePlan: async () => {
      const plan = await call("post", `${studentPath}/plans/generate`, { week_start: monday }, 201) as { id: string; tasks: Array<{ id: string; subject_id: string }> };
      plans.push(plan.id);
      return plan;
    },
  };
}

type Family = Awaited<ReturnType<typeof createFamily>>;
export const test = base.extend<{ family: Family; familyOptions: FamilyOptions }>({
  familyOptions: [{}, { option: true }],
  family: [async ({ request, familyOptions }, provide) => {
    const family = await createFamily(request, familyOptions);
    try { await provide(family); }
    finally { await family.dispose(); }
  }, { timeout: 45_000 }],
});

export async function login(page: Page, email: string, password = "Test1234!") {
  await page.goto("/login");
  await page.getByLabel("Địa chỉ Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng Nhập Ngay" }).click();
  await expect(page).toHaveURL(/\/(parent|student)\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1, name: /Tổng quan học tập|Xin chào,/ })).toBeVisible();
  await expect(page.getByRole("status", { name: "Đang tải dữ liệu" })).toHaveCount(0);
}
