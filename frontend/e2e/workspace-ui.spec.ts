import { expect, type Page } from "@playwright/test";
import { test, login } from "./fixtures/family";
import { selectNavigationTab } from "./helpers/navigation";

async function inspect(page: Page, name: string) {
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByRole("status", { name: "Đang tải dữ liệu" })).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  for (const mode of ["light", "dark"]) {
    const current = await page.locator("html").getAttribute("data-theme");
    if (current !== mode) await page.getByRole("button", { name: "Toggle Theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", mode);
    await page.mouse.move(0, 0);
    await expect.poll(() => page.evaluate(() => {
      const calendarOverflow = Array.from(document.querySelectorAll(".calendar-week, .calendar-day"))
        .some(element => element.scrollWidth > element.clientWidth + 1);
      const formOverflow = Array.from(document.querySelectorAll(".ant-modal:has(form)"))
        .some(element => element.scrollWidth > element.clientWidth + 1);
      return !calendarOverflow && !formOverflow && document.documentElement.scrollWidth <= innerWidth + 1;
    }), { message: `${name} in ${mode} must settle without horizontal overflow` }).toBe(true);
    const overflows = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth > innerWidth + 1,
      calendar: Array.from(document.querySelectorAll(".calendar-week, .calendar-day")).some(element => element.scrollWidth > element.clientWidth + 1),
      form: Array.from(document.querySelectorAll(".ant-modal:has(form)")).some(element => element.scrollWidth > element.clientWidth + 1),
      elements: Array.from(document.querySelectorAll<HTMLElement>("body *")).filter(element => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.right > innerWidth + 1 && getComputedStyle(element).position !== "fixed";
      }).slice(0, 8).map(element => ({
        tag: element.tagName,
        className: typeof element.className === "string" ? element.className : "",
        left: Math.round(element.getBoundingClientRect().left),
        right: Math.round(element.getBoundingClientRect().right),
        width: Math.round(element.getBoundingClientRect().width),
      })),
    }));
    expect(
      { page: overflows.page, calendar: overflows.calendar, form: overflows.form },
      `${name} in ${mode}; overflowing elements: ${JSON.stringify(overflows.elements)}`,
    ).toEqual({ page: false, calendar: false, form: false });
    await page.screenshot({ path: test.info().outputPath(`${name}-${mode}.png`), fullPage: true, scale: "css", animations: "disabled" });
    if (name === "student-tasks" && (page.viewportSize()?.width ?? 0) < 600) {
      await page.screenshot({ path: test.info().outputPath(`${name}-${mode}-viewport.png`), scale: "css", animations: "disabled" });
    }
  }
  await page.getByRole("button", { name: "Toggle Theme" }).click();
}

function observe(target: Page, errors: string[]) {
  target.on("pageerror", error => errors.push(error.message));
  target.on("console", entry => {
    if (entry.text().includes("[antd:") || (entry.type() === "error" && !entry.text().includes("401 (Unauthorized)"))) errors.push(entry.text());
  });
}

test.use({ familyOptions: {
  grade: 7, childName: "Trần Minh Anh", subjectCodes: ["MATH", "LITERATURE", "FOREIGN_LANGUAGE_1", "SCIENCE"],
  weekdays: [0, 1, 2, 3, 4, 5], availability: ["17:30", "20:30"], blockedTime: ["19:00", "19:30"],
  weeklyHoursTarget: 7, weakMath: true,
} });

test("parent pages, linked classes, goal lifecycle and student password recovery work with real data", async ({ page, request, family }) => {
  const { api, child, parentEmail, studentEmail, monday, selected, call } = family;
  const base = family.studentPath;
  const errors: string[] = [];
  observe(page, errors);
  await login(page,parentEmail);
  await page.goto(`/parent/timetable?student=${child.id}`);
  await selectNavigationTab(page, "Lớp học thêm", "Loại lịch");
  await page.getByRole("button",{name:"Thêm khung giờ"}).click();
  const extra = page.getByRole("dialog",{name:"Thêm lớp học thêm"});
  await extra.getByLabel("Bắt đầu").fill("14:00");
  await extra.getByLabel("Kết thúc").fill("15:00");
  await extra.getByRole("combobox",{name:"Môn liên quan trong kế hoạch"}).click();
  await page.locator(".ant-select-dropdown:visible .ant-select-item-option").filter({hasText:"Toán"}).click();
  await extra.getByRole("button",{name:"Đồng ý",exact:true}).click();
  await expect(extra).not.toBeVisible();
  const classes = await call("get",`${base}/extra-classes`);
  expect(classes[0].subject_id).toBe(selected.find((subject: {code:string}) => subject.code === "MATH").id);
  await expect(page.getByText("Đã gắn môn",{exact:true})).toBeVisible();
  const plan = await family.generatePlan();
  expect(plan!.tasks.length).toBeGreaterThanOrEqual(selected.length);
  expect(new Set(plan!.tasks.map(task => task.subject_id)).size).toBe(4);
  const parentScreens = [
    ["/parent/dashboard","parent-dashboard"], ["/parent/goals","parent-goals"], ["/parent/monitor","parent-report"], ["/parent/profile","parent-profile"],
    [`/parent/timetable?student=${child.id}`,"parent-timetable"],
    [`/parent/students/${child.id}/setup?tab=subjects`,"parent-subjects"], [`/parent/students/${child.id}/setup?tab=settings`,"parent-limits"],
  ];
  for(const [path,name] of parentScreens) {await page.goto(path);await inspect(page,name);}
  await page.goto(`/parent/goals?student=${child.id}`);
  const goalCard = page.locator(".goal-card").first();
  const previewTarget = async () => (await call("get",`${base}/plans/preview?week_start=${monday}`)).weekly_target_minutes;
  await goalCard.getByRole("button",{name:"Hoàn thành mục tiêu",exact:true}).click();
  await page.locator(".ant-popconfirm:visible").getByRole("button",{name:"Hoàn thành",exact:true}).click();
  await expect(goalCard.getByText("Hoàn thành",{exact:true})).toBeVisible();
  expect(await previewTarget()).toBe(300);
  await goalCard.getByRole("button",{name:"Mở lại mục tiêu",exact:true}).click();
  await page.locator(".ant-popconfirm:visible").getByRole("button",{name:"Mở lại",exact:true}).click();
  await expect(goalCard.getByText("Đang diễn ra",{exact:true})).toBeVisible();
  expect(await previewTarget()).toBe(420);
  await goalCard.getByRole("button",{name:"Dừng mục tiêu",exact:true}).click();
  await page.locator(".ant-popconfirm:visible").getByRole("button",{name:"Dừng mục tiêu",exact:true}).click();
  await expect(goalCard.getByText("Đã hủy",{exact:true})).toBeVisible();
  expect(await previewTarget()).toBe(300);
  await goalCard.getByRole("button",{name:"Mở lại mục tiêu",exact:true}).click();
  await page.locator(".ant-popconfirm:visible").getByRole("button",{name:"Mở lại",exact:true}).click();
  await expect(goalCard.getByText("Đang diễn ra",{exact:true})).toBeVisible();
  await page.goto(`/parent/students/${child.id}/setup?tab=preview`);
  await page.getByLabel("Ngày thứ Hai đầu tuần").fill(monday);
  await expect(page.getByText(/Kế hoạch tuần · \d+ phiên/)).toBeVisible();
  await inspect(page,"parent-preview");
  await page.goto("/parent/dashboard");
  await page.getByRole("button",{name:"Đặt lại mật khẩu",exact:true}).click();
  const reset = page.getByRole("dialog",{name:"Đặt lại mật khẩu cho Trần Minh Anh"});
  await expect(reset.getByText(studentEmail,{exact:true})).toBeVisible();
  await reset.getByLabel("Mật khẩu mới").fill("New-password-123!");
  await reset.getByRole("button",{name:"Đồng ý",exact:true}).click();
  await expect(reset).not.toBeVisible();
  const old = await request.post(`${api}/api/v1/auth/login`,{data:{email:studentEmail,password:"Test1234!"}});
  expect(old.status()).toBe(401);
  const newSession = await request.post(`${api}/api/v1/auth/login`,{data:{email:studentEmail,password:"New-password-123!"}});
  expect(newSession.status()).toBe(200);
  expect(errors).toEqual([]);
});

test("student pages, skip flow, focus timer and selected-week parent reports work with real data", async ({ page, browser, family }) => {
  const { child, parentEmail, studentEmail, monday } = family;
  const plan = await family.generatePlan();
  const errors: string[] = [];
  const observePage = (target: Page) => observe(target, errors);
  observePage(page);
  await login(page, parentEmail);
  const context = await browser.newContext({baseURL:process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173",viewport:page.viewportSize() ?? undefined});
  try {
    const student = await context.newPage();observePage(student);
    await login(student,studentEmail);
    for(const [path,name] of [
      ["/student/dashboard","student-dashboard"],[`/student/study-plan?week=${monday}`,"student-plan"],[`/student/calendar?week=${monday}`,"student-calendar"],[`/student/tasks?week=${monday}`,"student-tasks"],["/student/curriculum","student-curriculum"],["/student/profile","student-profile"],
    ]) {await student.goto(path);await inspect(student,name);}
    await student.goto(`/student/calendar?week=${monday}`);
    await student.getByRole("button",{name:"Xem phiên học"}).first().click();
    await expect(student).toHaveURL(/\/student\/tasks\?week=/);
    expect(new URL(student.url()).searchParams.get("week")).toBe(monday);
    await expect(student.locator(".task-highlighted:visible").first()).toBeVisible();
    await student.reload();
    await expect(student.getByRole("heading",{name:"Phiên học",exact:true})).toBeVisible();
    await expect(student.getByRole("button",{name:"Bắt đầu",exact:true}).first()).toBeVisible();
    await student.getByRole("radio",{name:"Theo trạng thái"}).locator("..").click();
    await expect(student.locator(".task-kanban-grid")).toBeVisible();
    await inspect(student,"student-board");
    await student.getByRole("radio",{name:"Danh sách"}).locator("..").click();
    const firstSession = student.locator(".agenda-session").first();
    const options = firstSession.getByRole("button",{name:/Tùy chọn phiên/});
    if(await options.count()) {
      await options.click();
      await expect(student.getByRole("menuitem",{name:"Bỏ qua phiên này"})).toBeVisible();
      await student.getByRole("menuitem",{name:"Bỏ qua phiên này"}).click();
      const skipDialog = student.getByRole("dialog",{name:"Bỏ qua phiên học"});
      await skipDialog.getByRole("button",{name:"Tiếp tục học",exact:true}).click();
      await options.click();
      await expect(student.getByRole("menuitem",{name:"Bỏ qua phiên này"})).toBeVisible();
      await student.getByRole("menuitem",{name:"Bỏ qua phiên này"}).click();
      await skipDialog.locator("#skip-learning-reason").fill("Hôm nay con cần nghỉ ngơi.");
      await skipDialog.getByRole("button",{name:"Bỏ qua phiên",exact:true}).click();
    } else {
      await firstSession.getByRole("button",{name:"Bỏ qua",exact:true}).click();
      const confirm = student.locator(".ant-popconfirm:visible");
      await confirm.getByRole("button",{name:"Tiếp tục học"}).click();
      await firstSession.getByRole("button",{name:"Bỏ qua",exact:true}).click();
      await student.locator(".ant-popconfirm:visible").getByRole("button",{name:"Bỏ qua",exact:true}).click();
    }
    await expect(student.getByText("Đã bỏ qua phiên học",{exact:true})).toBeVisible();
    await expect(student.locator(".agenda-session")).toHaveCount(plan!.tasks.length);
    await expect(student.getByRole("button",{name:"Bắt đầu",exact:true}).first()).toBeVisible();
    await student.getByRole("button",{name:"Đồng hồ Pomodoro"}).click();
    const drawer = student.getByRole("dialog",{name:"Đồng hồ Pomodoro"});
    await student.clock.install();
    await expect(drawer.getByRole("timer")).toHaveText("25:00");
    await drawer.getByRole("button",{name:"Bắt đầu",exact:true}).click();
    await student.clock.fastForward(2_100);
    await expect(drawer.getByRole("timer")).toHaveText("24:58");
    await drawer.getByRole("button",{name:"Tạm dừng",exact:true}).click();
    const paused = await drawer.getByRole("timer").textContent();
    await student.clock.fastForward(60_000);
    await expect(drawer.getByRole("timer")).toHaveText(paused!);
    await drawer.getByRole("radio",{name:"Nghỉ ngắn"}).locator("..").click();
    await expect(drawer.getByRole("timer")).toHaveText("05:00");
    await drawer.getByRole("button",{name:"Bắt đầu",exact:true}).click();
    await student.clock.fastForward(300_000);
    await expect(drawer.getByRole("timer")).toHaveText("00:00");
    await expect(student.getByText("Đã hết thời gian nghỉ. Bạn có thể bắt đầu phiên học tiếp theo.",{exact:true})).toHaveCount(1);
    await drawer.getByRole("button",{name:"Bắt đầu lại"}).click();
    await expect(drawer.getByRole("timer")).toHaveText("05:00");
    await drawer.getByRole("button",{name:"Tạm dừng"}).click();
    await drawer.getByRole("button",{name:"Đặt lại"}).click();
    await drawer.getByRole("button",{name:"Đóng",exact:true}).click();
  } finally {await context.close();}
  await page.bringToFront();
  await page.goto(`/parent/monitor?student=${child.id}&week=${monday}`);
  await expect(page.getByText(`0 / ${plan!.tasks.length} phiên trong tuần được chọn`,{exact:true})).toBeVisible();
  await expect(page.getByText("1 bỏ qua",{exact:true})).toBeVisible();
  await expect(page.getByText("Đã hiểu cách làm sau khi tự luyện tập.",{exact:true})).toHaveCount(0);
  await expect(page.getByRole("figure",{name:"Thời gian học từng ngày"})).toBeVisible();
  await inspect(page,"parent-report-selected-week");
  await page.reload();
  await expect(page.getByText(`0 / ${plan!.tasks.length} phiên trong tuần được chọn`,{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Tuần trước",exact:true}).click();
  await expect(page.getByText("0 / 0 phiên trong tuần được chọn",{exact:true})).toBeVisible();
  await expect(page.getByText("Đã hiểu cách làm sau khi tự luyện tập.",{exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Tuần sau",exact:true}).click();
  await expect(page.getByText(`0 / ${plan!.tasks.length} phiên trong tuần được chọn`,{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Xem kế hoạch tuần",exact:true}).click();
  await expect(page.getByLabel("Ngày thứ Hai đầu tuần")).toHaveValue(monday);
  await page.reload();
  await expect(page.getByLabel("Ngày thứ Hai đầu tuần")).toHaveValue(monday);
  expect(errors).toEqual([]);
});
