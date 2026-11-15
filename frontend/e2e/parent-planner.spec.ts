import { expect, type Locator, type Page } from "@playwright/test";
import { test, login } from "./fixtures/family";
import { registerParent } from "./helpers/registration";
import { selectNavigationTab } from "./helpers/navigation";

type LearningQuestion = {
  id: string; type: string; stage: string; required: boolean;
  options?: Array<{ id: string; text: string }>;
  pairs?: Array<{ id: string; text: string }>;
  left_items?: Array<{ id: string; text: string }>;
};

async function answerLearningStage(page: Page, questions: LearningQuestion[], stage: string) {
  for (const question of questions.filter(item => item.stage === stage)) {
    const card = page.locator(`[aria-labelledby="question-${question.id}"]`);
    if (question.type === "single_choice") await card.locator('input[type="radio"]').first().check();
    else if (question.type === "multi_choice") await card.locator('input[type="checkbox"]').first().check();
    else if (question.type === "ordering") await card.getByRole("button", { name: "Xác nhận thứ tự" }).click();
    else if (question.type === "matching") {
      const pairs = question.left_items ?? question.pairs ?? [];
      for (let index = 0; index < pairs.length; index++) {
        await card.getByRole("combobox").nth(index).click();
        await page.locator(".ant-select-dropdown:visible .ant-select-item-option").first().click();
      }
    } else if (question.type === "short_answer") {
      await card.getByRole("textbox").fill("Em sẽ giải từng bước và kiểm tra lại kết quả.");
    } else {
      await card.locator("input").fill("1");
    }
  }
}

async function checkThemesAndLayout(page: Page) {
  await expect(page.locator(".ant-modal-wrap:visible"), "Dialogs must finish closing before interacting with the page").toHaveCount(0);
  const initial = await page.locator("html").getAttribute("data-theme");
  for (const theme of [initial, initial === "dark" ? "light" : "dark"]) {
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme!);
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(0, 0);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      { message: `Layout must settle without horizontal overflow in ${theme} mode` }).toBe(true);
    const layout = await page.evaluate(() => {
      // Resolve the CSS colors in the browser. Production CSS can shorten
      // #ffffff to #fff; token text is not a fixed six-digit color format.
      const probe = document.createElement("span");
      probe.style.cssText = "color:var(--text-secondary);background-color:var(--bg-surface)";
      document.body.append(probe);
      const style = getComputedStyle(probe);
      const foreground = style.color, background = style.backgroundColor;
      probe.remove();
      return { overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        overflowElements: Array.from(document.querySelectorAll("body *")).filter(element => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.right > window.innerWidth + 1 && getComputedStyle(element).position !== "fixed";
        }).slice(0, 8).map(element => ({ tag: element.tagName, className: element.className, width: Math.round(element.getBoundingClientRect().width) })),
        foreground, background };
    });
    expect(layout.overflow, `${page.url()} in ${theme} mode: ${JSON.stringify(layout.overflowElements)}`).toBe(false);
    const luminance = (color: string) => {
      expect(color).toMatch(/^rgb/);
      const rgb = color.match(/[\d.]+/g)!.slice(0, 3).map(value => Number(value) / 255)
        .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    };
    const a = luminance(layout.foreground), b = luminance(layout.background);
    expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toBeGreaterThanOrEqual(4.5);
    await page.getByRole("button", { name: "Toggle Theme" }).click();
  }
}

async function expectModalReady(page: Page, dialog: Locator) {
  await expect(dialog).toBeVisible();
  await expect(page.locator(".ant-modal-wrap").filter({ has: dialog })).toHaveAttribute("aria-busy", "false");
}

test("parent configures a weekly plan and student sees the same scheduled lessons", async ({ page, browser }) => {
  const pageErrors: string[] = [];
  const observe = (target: Page) => {
    target.on("pageerror", (error) => pageErrors.push(error.message));
    target.on("console", (entry) => {
      if (entry.text().includes("[antd: List]")) pageErrors.push(entry.text());
    });
  };
  observe(page);
  const openTab = (name: string) => selectNavigationTab(page, name,
    name === "Thời gian có thể học" ? "Loại lịch" : "Phần thiết lập");
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const childName = `Học sinh E2E ${suffix}`;

  await registerParent(page, `parent-e2e-${suffix}@example.com`);
  await expect(page.getByRole("heading", { name: "Tổng quan học tập" })).toBeVisible();
  await checkThemesAndLayout(page);
  if (test.info().project.name.startsWith("mobile")) {
    await page.getByRole("button", { name: "Mở menu" }).click();
    await expect(page.getByRole("menuitem", { name: /Lịch học & Lớp thêm/ })).toBeVisible();
    await page.getByRole("button", { name: "Đóng menu" }).click();
  }

  await page.getByRole("button", { name: "Thêm học sinh" }).click();
  const dialog = page.getByRole("dialog", { name: "Thêm học sinh", exact: true });
  await expectModalReady(page, dialog);
  const fullName = dialog.getByLabel("Họ tên");
  await fullName.fill(childName);
  await expect(fullName).toHaveValue(childName);
  await fullName.blur();
  const [created] = await Promise.all([
    page.waitForResponse(response => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/v1/students"),
    dialog.getByRole("button", { name: "Đồng ý", exact: true }).click(),
  ]);
  expect(created.status()).toBe(201);
  expect((await created.json()).data.full_name).toBe(childName);
  await expect(dialog).toBeHidden();
  await expect(page.getByText(childName, { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByText(childName, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Thiết lập kế hoạch" }).click();
  await expect(page.getByRole("heading", { name: `Thiết lập kế hoạch cho ${childName}` })).toBeVisible();
  const setupUrl = page.url();
  await checkThemesAndLayout(page);

  await page.getByRole("button", { name: "Chọn môn" }).click();
  const subjectDialog = page.getByRole("dialog", { name: "Chọn môn học" });
  await expectModalReady(page, subjectDialog);
  await subjectDialog.getByRole("combobox", { name: /Môn/ }).click();
  const choices = page.locator(".ant-select-dropdown:visible");
  await choices.locator(".ant-select-item-option").filter({ hasText: /^Toán/ }).click({ timeout: 10_000 });
  await subjectDialog.getByRole("button", { name: "Đồng ý" }).click();
  await expect(page.getByText("Toán", { exact: true })).toBeVisible();

  await openTab("Lịch và thời gian");
  await openTab("Thời gian có thể học");
  await page.getByRole("button", { name: "Thêm khung giờ" }).click();
  const scheduleDialog = page.getByRole("dialog", { name: "Thêm thời gian có thể học" });
  const startTime = scheduleDialog.getByLabel("Giờ bắt đầu");
  const endTime = scheduleDialog.getByLabel("Giờ kết thúc");
  const saveAvailability = async (weekdays: number[]) => {
    await expectModalReady(page, scheduleDialog);
    for (const weekday of weekdays) {
      await scheduleDialog.getByRole("checkbox", { name: ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"][weekday] }).check();
    }
    await startTime.fill("18:00");
    await startTime.blur();
    await endTime.fill("19:00");
    await endTime.blur();
    await expect(startTime).toHaveValue("18:00");
    await expect(endTime).toHaveValue("19:00");
    const [savedResponses] = await Promise.all([
      Promise.all(weekdays.map(weekday => page.waitForResponse(response =>
        response.request().method() === "POST" &&
        new URL(response.url()).pathname.endsWith("/availability") &&
        response.request().postDataJSON().weekday === weekday))),
      scheduleDialog.getByRole("button", { name: "Đồng ý", exact: true }).click(),
    ]);
    for (const saved of savedResponses) {
      expect(saved.ok()).toBe(true);
      expect(saved.request().postDataJSON()).toMatchObject({ start_time: "18:00", end_time: "19:00" });
    }
    await expect(scheduleDialog).toBeHidden();
  };
  await saveAvailability([0, 1]);
  await expect(page.getByText("18:00–19:00")).toBeVisible();
  await expect(page.locator(".schedule-row").filter({ hasText: "Thứ Ba" })).toContainText("18:00–19:00");

  await openTab("Ăn, nghỉ và việc khác");
  await page.getByRole("button", { name: "Thêm khung giờ" }).click();
  const blockedDialog = page.getByRole("dialog", { name: "Thêm ăn, nghỉ và việc khác" });
  await expectModalReady(page, blockedDialog);
  await blockedDialog.getByRole("checkbox", { name: "Thứ Hai" }).check();
  await blockedDialog.getByRole("checkbox", { name: "Thứ Tư" }).check();
  await blockedDialog.getByLabel("Giờ bắt đầu").fill("19:00");
  await blockedDialog.getByLabel("Giờ kết thúc").fill("19:30");
  await blockedDialog.getByLabel("Hoạt động").fill("Ăn tối");
  const [blockedResponses] = await Promise.all([
    Promise.all([0, 2].map(weekday => page.waitForResponse(response =>
      response.request().method() === "POST" &&
      new URL(response.url()).pathname.endsWith("/blocked-times") &&
      response.request().postDataJSON().weekday === weekday))),
    blockedDialog.getByRole("button", { name: "Đồng ý", exact: true }).click(),
  ]);
  for (const saved of blockedResponses) expect(saved.ok()).toBe(true);
  await expect(blockedDialog).toBeHidden();

  // A completed Monday session still consumes Monday's same-subject density after archival.
  await openTab("Xem trước giờ học");
  const localDate = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const daysUntilMonday = (8 - localDate.getUTCDay()) % 7 || 7;
  const nextMonday = new Date(localDate.getTime() + daysUntilMonday * 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel("Ngày thứ Hai đầu tuần").fill(nextMonday);
  await expect(page.getByText(/Mục tiêu 5 giờ/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Tạo kế hoạch tuần" })).toBeEnabled();
  await page.getByRole("button", { name: "Tạo kế hoạch tuần" }).click();
  await expect(page.getByText(/Kế hoạch tuần · \d+ phiên/)).toBeVisible();
  const firstPlannedTitle = (await page.locator(".session-card-title").first().textContent())?.trim();
  expect(firstPlannedTitle).toBeTruthy();
  await expect(page.getByText(/Lúc tạo kế hoạch đã xếp .*mục tiêu 5 giờ/)).toBeVisible();
  await expect(page.getByText(/Gợi ý (AI|hệ thống)/).first()).toBeVisible();
  await checkThemesAndLayout(page);

  await openTab("Giới hạn học");
  await expect(page.getByLabel("Tối đa phút/ngày")).toHaveValue("120");
  await checkThemesAndLayout(page);
  await openTab("Mục tiêu");
  await checkThemesAndLayout(page);

  await page.goto("/parent/dashboard");
  await expect(page.getByText(firstPlannedTitle!, { exact: true }).first()).toBeVisible();
  await page.goto(setupUrl);

  await page.getByRole("button", { name: "← Hồ sơ học sinh" }).click();
  await page.getByRole("button", { name: "Cấp tài khoản" }).click();
  const accountDialog = page.getByRole("dialog", { name: `Cấp tài khoản cho ${childName}` });
  const studentEmail = `student-e2e-${suffix}@example.com`;
  await accountDialog.getByLabel("Email đăng nhập").fill(studentEmail);
  await accountDialog.getByLabel("Mật khẩu").fill("Test1234!");
  await accountDialog.getByRole("button", { name: "Đồng ý" }).click();
  await expect(page.getByRole("button", { name: "Đặt lại mật khẩu" })).toBeVisible();

  const studentContext = await browser.newContext({
    baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173",
    viewport: page.viewportSize() ?? undefined,
  });
  try {
    const studentPage = await studentContext.newPage();
    observe(studentPage);
    await studentPage.goto("/login");
    await studentPage.getByLabel("Địa chỉ Email").fill(studentEmail);
    await studentPage.getByLabel("Mật khẩu").fill("Test1234!");
    await studentPage.getByRole("button", { name: "Đăng Nhập Ngay" }).click();
    await expect(studentPage).toHaveURL(/\/student\/dashboard$/);
    await expect(studentPage.getByTestId("next-session-summary")).toContainText(firstPlannedTitle!);
    await checkThemesAndLayout(studentPage);
    await studentPage.goto("/student/curriculum");
    await expect(studentPage.getByRole("heading", { name: "Chương trình học" })).toBeVisible();
    await studentPage.getByText("Toán", { exact: true }).click();
    await expect(studentPage.getByText("Chưa học").first()).toBeVisible();
    await checkThemesAndLayout(studentPage);
    await studentPage.goto("/student/study-plan");
    await studentPage.getByRole("button", { name: "Tuần sau" }).click();
    await expect(studentPage.getByText("Toán", { exact: true }).first()).toBeVisible();
    await expect(studentPage.getByText(/Mục tiêu tuần: 300 phút/)).toBeVisible();
    await expect(studentPage.getByText(/Gợi ý (AI|hệ thống)/).first()).toBeVisible();
    await checkThemesAndLayout(studentPage);
    await studentPage.getByRole("button", { name: "Mở phiên học", exact: true }).click();
    await expect(studentPage).toHaveURL(new RegExp(`/student/tasks\\?week=${nextMonday}$`));
    if (test.info().project.name.startsWith("mobile")) {
      await expect(studentPage.locator(".agenda-session").first()).toBeVisible();
      const horizontalOverflow = await studentPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(horizontalOverflow).toBe(false);
    }
    await expect(studentPage.getByRole("button", { name: "Bắt đầu" }).first()).toBeVisible();
    await checkThemesAndLayout(studentPage);
  } finally { await studentContext.close(); }
  expect(pageErrors).toEqual([]);
});

test("student completes a lesson and parent archives the plan with its progress preserved", async ({ page, browser, family }) => {
  const pageErrors: string[] = [];
  const observe = (target: Page) => {
    target.on("pageerror", error => pageErrors.push(error.message));
    target.on("console", entry => { if (entry.text().includes("[antd: List]")) pageErrors.push(entry.text()); });
  };
  observe(page);
  const nextMonday = family.monday;
  const setupUrl = `/parent/students/${family.child.id}/setup?tab=subjects`;
  const openTab = (name: string) => selectNavigationTab(page, name, "Phần thiết lập");
  const plan = await family.generatePlan();
  expect(plan.tasks.length).toBeGreaterThan(0);
  await login(page, family.parentEmail);
  const studentContext = await browser.newContext({ baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173", viewport: page.viewportSize() ?? undefined });
  try {
    const studentPage = await studentContext.newPage();
    observe(studentPage);
    await login(studentPage, family.studentEmail);
    await studentPage.goto(`/student/tasks?week=${nextMonday}`);
    const learningSessionResponse = studentPage.waitForResponse(response =>
      new URL(response.url()).pathname.match(/\/api\/v1\/study-tasks\/[^/]+\/learning-session$/) !== null);
    await studentPage.getByRole("button", { name: "Bắt đầu" }).first().click();
    await expect(studentPage).toHaveURL(/\/student\/tasks\/[^/]+\/learn$/);
    const session = (await (await learningSessionResponse).json()).data as {
      task: { id: string }; unit: { title: string; blocks: Array<{ id: string; type: string }> }; questions: LearningQuestion[];
    };
    await expect(studentPage.getByRole("heading", { name: session.unit.title, level: 1 })).toBeVisible();
    await studentPage.getByRole("button", { name: "Bắt đầu học", exact: true }).click();
    await answerLearningStage(studentPage, session.questions, "warmup");
    await studentPage.getByRole("button", { name: "Tiếp tục", exact: true }).click();
    for (const block of session.unit.blocks) {
      const article = studentPage.locator(`[aria-labelledby="block-${block.id}"]`);
      if (block.type === "flashcards") {
        const cards = article.locator(".learning-flashcard");
        for (let index = 0; index < await cards.count(); index++) await cards.nth(index).click();
      }
      await article.getByRole("button", { name: "Đã đọc và sẵn sàng thực hành", exact: true }).click();
    }
    await studentPage.getByRole("button", { name: "Tiếp tục", exact: true }).click();
    await answerLearningStage(studentPage, session.questions, "practice");
    await studentPage.getByRole("button", { name: "Tiếp tục", exact: true }).click();
    await answerLearningStage(studentPage, session.questions, "exit");
    await studentPage.getByRole("button", { name: "Nhìn lại bài làm", exact: true }).click();
    await studentPage.getByRole("button", { name: "Nộp bài và xem kết quả", exact: true }).click();
    await expect(studentPage.getByText("ĐÃ LƯU BÀI LÀM CỦA EM", { exact: true })).toBeVisible();
    await expect(studentPage.getByText(/Ước lượng tạm thời|Đã xác nhận qua ôn lại|Đang củng cố/).first()).toBeVisible();
    await studentPage.goto("/student/curriculum");
    await expect(studentPage.getByText(/1\/\d+ chủ đề đã học/)).toBeVisible();
    await studentPage.goto("/student/calendar");
    await checkThemesAndLayout(studentPage);
  } finally {
    await studentContext.close();
    // Mirror the user's return to the parent tab after the student window closes.
    await page.bringToFront();
  }
  await test.step("Phụ huynh trở lại kế hoạch sau khi học sinh nộp bài", async () => {
    await expect.poll(() => page.evaluate(() => document.visibilityState)).toBe("visible");
    await page.goto(setupUrl);
    await openTab("Xem trước giờ học");
    await expect.poll(() => new URL(page.url()).searchParams.get("tab")).toBe("preview");
  });
  await page.getByLabel("Ngày thứ Hai đầu tuần").fill(nextMonday);
  const archiveButton = page.getByRole("button", { name: "Lưu trữ kế hoạch", exact: true });
  // Leave room for the confirmation before it is positioned. Scrolling an
  // already-open popup can make Firefox flip it between pointer down/up.
  await archiveButton.evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await archiveButton.click();
  const archiveConfirmation = page.locator(".ant-popconfirm:visible");
  await expect(archiveConfirmation.getByRole("button", { name: "Lưu trữ", exact: true })).toBeEnabled();
  await expect(archiveConfirmation).toBeInViewport({ ratio: 1 });
  await expect(archiveConfirmation).toHaveCSS("opacity", "1");
  const archived = page.waitForResponse(response => response.request().method() === "POST"
    && /\/api\/v1\/study-plans\/[^/]+\/archive$/.test(new URL(response.url()).pathname));
  await archiveConfirmation.getByRole("button", { name: "Lưu trữ", exact: true }).click();
  expect((await archived).status()).toBe(200);
  await expect(archiveConfirmation).toBeHidden();
  await expect(page.getByText("Đã lưu trữ kế hoạch; kết quả học vẫn được giữ")).toBeVisible();
  await expect(page.getByRole("button", { name: "Tạo kế hoạch tuần", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Xem kế hoạch", exact: true }).first().click();
  const archivedPlan = page.getByRole("dialog", { name: "Chi tiết kế hoạch đã lưu" });
  await expectModalReady(page, archivedPlan);
  await expect(archivedPlan.getByText("Đã hoàn thành", { exact: true })).toHaveCount(1);
  // WebKit can report a stable close button while the modal is still at the
  // opening animation's scale(.2). Wait for the actual interactive surface.
  await expect(archivedPlan).toBeInViewport();
  await expect(archivedPlan).toHaveCSS("opacity", "1");
  await archivedPlan.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(archivedPlan).toBeHidden();
  await checkThemesAndLayout(page);
  await page.screenshot({ path: test.info().outputPath("plan-history.png"), fullPage: true });
  await page.goto("/parent/monitor");
  await expect(page.getByRole("heading", { name: "Báo cáo học tập" })).toBeVisible();
  await expect(page.getByText(/Đã học 1\/\d+ chủ đề/)).toBeVisible();
  await checkThemesAndLayout(page);
  await page.goto("/parent/timetable");
  await checkThemesAndLayout(page);
  await page.goto("/parent/goals");
  await checkThemesAndLayout(page);
  expect(pageErrors).toEqual([]);
});

test("parent selects the school branch and only sees its topics", async ({ page, request }) => {
  await page.addInitScript(() => { localStorage.setItem("app_theme", "dark"); });
  const api = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000";
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `branch-e2e-${suffix}@example.com`;
  const registered = await registerParent(page, email, "Branch E2E parent");
  const token = (await registered.json()).data.access_token;
  const headers = { Authorization: `Bearer ${token}` };
  const child = await request.post(`${api}/api/v1/students`, {
    headers, data: { full_name: "Branch E2E child", grade: 8 },
  });
  expect(child.status()).toBe(201);
  const studentId = (await child.json()).data.id;
  await expect(page).toHaveURL(/\/parent\/dashboard$/);
  // The fixture was created through the API after registration; refresh the
  // browser query cache before interacting with that newly created child.
  await page.reload();
  await page.getByRole("button", { name: "Thiết lập kế hoạch" }).click();
  await page.getByRole("button", { name: "Chọn môn" }).click();
  const dialog = page.getByRole("dialog", { name: "Chọn môn học" });
  await expectModalReady(page, dialog);
  let releaseVariants!: () => void;
  const variantsGate = new Promise<void>(resolve => { releaseVariants = resolve; });
  await page.route("**/api/v1/curriculum/grades/8/subjects/*/variants", async route => {
    await variantsGate;
    await route.continue();
  });
  let selectedBranchId = "";
  try {
    await dialog.getByRole("combobox", { name: /Môn$/ }).click();
    await page.getByRole("option", { name: /^Tin học ·/ }).click();
    await expect(dialog).toContainText("Tin học ·");
    const branch = dialog.getByRole("combobox", { name: "Nhánh/mô đun trường đang dạy" });
    await expect(branch).toBeVisible();
    await expect(branch).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Đồng ý", exact: true })).toBeDisabled();
    const variantsResponse = page.waitForResponse(response => response.request().method() === "GET"
      && /\/api\/v1\/curriculum\/grades\/8\/subjects\/[^/]+\/variants$/.test(new URL(response.url()).pathname));
    releaseVariants();
    const variants = await variantsResponse;
    expect(variants.status()).toBe(200);
    const variant = ((await variants.json()).data as Array<{ id: string; name: string; topic_count: number }>)
      .find(item => /phần mềm chỉnh sửa ảnh/.test(item.name));
    expect(variant, "The real catalog must contain the requested school branch").toBeTruthy();
    expect(variant!.topic_count).toBeGreaterThan(0);
    selectedBranchId = variant!.id;
    await expect(branch).toBeEnabled();
    await branch.click();
    await page.getByRole("option", { name: variant!.name, exact: true }).click();
    await expect(dialog).toContainText(variant!.name);
    const savedResponse = page.waitForResponse(response => response.request().method() === "POST"
      && new URL(response.url()).pathname === `/api/v1/students/${studentId}/subjects`);
    await dialog.getByRole("button", { name: "Đồng ý", exact: true }).click();
    const saved = await savedResponse;
    expect(saved.status()).toBe(201);
    expect(saved.request().postDataJSON().curriculum_variant_id).toBe(selectedBranchId);
  } finally { releaseVariants(); }
  await expect(dialog).toBeHidden();
  await expect(page.locator(".ant-modal-wrap:visible")).toHaveCount(0);
  await page.getByRole("button", { name: "Chủ đề", exact: true }).click();
  const topics = page.getByRole("dialog", { name: "Chương trình Tin học · Lớp 8" });
  await expectModalReady(page, topics);
  await expect(topics.getByText("Nhánh đã chọn")).toHaveCount(2);
  await expect(topics.getByText(/Công cụ chỉnh sửa ảnh/).first()).toBeVisible();
  await topics.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(topics).toBeHidden();
  await expect(page.locator(".ant-modal-wrap:visible")).toHaveCount(0);
  await checkThemesAndLayout(page);
  const selections = await request.get(`${api}/api/v1/students/${studentId}/subjects`, { headers });
  expect((await selections.json()).data[0].curriculum_variant_id).toBe(selectedBranchId);
});
