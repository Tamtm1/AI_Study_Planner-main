import { expect, test } from "@playwright/test";
import { selectNavigationTab } from "./helpers/navigation";
import { registerParent } from "./helpers/registration";

test("setup navigation survives returning to the parent tab, theme changes, reload and viewport changes", async ({ page, browser, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const registered = await registerParent(page, `navigation-${suffix}@example.com`);
  const api = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000";
  const response = await request.post(`${api}/api/v1/students`, {
    headers: { Authorization: `Bearer ${(await registered.json()).data.access_token}` },
    data: { full_name: "Học sinh kiểm tra điều hướng", grade: 6 },
  });
  expect(response.status()).toBe(201);
  const student = (await response.json()).data;
  const setupPath = `/parent/students/${student.id}/setup?tab=subjects&from=navigation-return`;
  const sections = [
    ["Môn học", "subjects"], ["Mục tiêu", "goals"], ["Lịch và thời gian", "schedule"],
    ["Giới hạn học", "settings"], ["Xem trước giờ học", "preview"],
  ] as const;
  const schedules = [
    ["Lịch học ở trường", "school-schedule"], ["Lớp học thêm", "extra-classes"],
    ["Thời gian có thể học", "availability"], ["Ăn, nghỉ và việc khác", "blocked-times"],
  ] as const;

  for (const theme of ["light", "dark"]) {
    await page.goto(setupPath);
    await expect(page.getByRole("combobox", { name: "Phần thiết lập" })).toHaveValue("subjects");
    if (await page.locator("html").getAttribute("data-theme") !== theme) {
      await page.getByRole("button", { name: "Toggle Theme" }).click();
    }
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await page.locator(".app-content-footer").scrollIntoViewIfNeeded();

    // A second authenticated context is used by the full parent/student flow.
    // Exercise the window handoff before choosing the final navigation option.
    const otherContext = await browser.newContext({ baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173" });
    try {
      const otherPage = await otherContext.newPage();
      await otherPage.goto("/login");
      await expect(otherPage.getByRole("button", { name: "Đăng Nhập Ngay" })).toBeVisible();
    } finally {
      await otherContext.close();
      await page.bringToFront();
    }
    await expect.poll(() => page.evaluate(() => document.visibilityState)).toBe("visible");
    await page.goto(setupPath);
    await selectNavigationTab(page, "Xem trước giờ học", "Phần thiết lập");
    await expect(page.getByLabel("Ngày thứ Hai đầu tuần")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("combobox", { name: "Phần thiết lập" })).toHaveValue("preview");

    for (const [label, value] of sections) {
      await selectNavigationTab(page, label, "Phần thiết lập");
      await expect(page.getByRole("combobox", { name: "Phần thiết lập" })).toHaveValue(value);
      const params = new URL(page.url()).searchParams;
      expect(params.get("tab")).toBe(value);
      expect(params.get("from")).toBe("navigation-return");
      if (value === "schedule") {
        for (const [scheduleLabel, scheduleValue] of schedules) {
          await selectNavigationTab(page, scheduleLabel, "Loại lịch");
          await expect(page.getByRole("combobox", { name: "Loại lịch" })).toHaveValue(scheduleValue);
        }
      }
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    const control = page.getByRole("combobox", { name: "Phần thiết lập" });
    expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await control.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(control).toBeFocused();
    await expect(control).toHaveCSS("outline-style", "solid");
    await page.screenshot({ path: test.info().outputPath(`setup-navigation-${theme}.png`), fullPage: true });
  }

  // Desktop tabs and mobile pickers share the same route/state on resize.
  await page.setViewportSize({ width: 1024, height: 768 });
  await selectNavigationTab(page, "Giới hạn học", "Phần thiết lập");
  await expect(page.getByRole("combobox", { name: "Phần thiết lập", includeHidden: true })).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("combobox", { name: "Phần thiết lập" })).toHaveValue("settings");

  await page.goto(`/parent/timetable?student=${student.id}`);
  for (const [label, value] of schedules) {
    await selectNavigationTab(page, label, "Loại lịch");
    await expect(page.getByRole("combobox", { name: "Loại lịch" })).toHaveValue(value);
  }
});
