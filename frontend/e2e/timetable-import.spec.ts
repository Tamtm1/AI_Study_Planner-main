import { expect, test } from "@playwright/test";

test("successful import closes before slow schedule refresh; failed import keeps edits", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("access_token", "test-token");
    localStorage.setItem("auth_user", JSON.stringify({ id: "parent", fullName: "Parent", role: "parent" }));
  });
  let applied = false, failApply = true, scans = 0, applies = 0;
  let applyRespondedAt = 0;
  let releaseRefresh!: () => void;
  const refreshGate = new Promise<void>(resolve => { releaseRefresh = resolve; });
  const slots = [{ weekday: 0, session: "morning", period: 1, start_time: "07:15", end_time: "08:00", subject_name: "Toán" }];
  await page.route("**/api/v1/**", async route => {
    const path = new URL(route.request().url()).pathname;
    const headers = { "access-control-allow-origin": process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173", "access-control-allow-credentials": "true" };
    const reply = (data: unknown, status = 200) => route.fulfill({ status, headers, json: { data } });
    if (path.endsWith("/auth/me")) return reply({ id: "parent", full_name: "Parent", role: "parent" });
    if (path.endsWith("/auth/refresh")) return reply({ access_token: "test-token" });
    if (path === "/api/v1/students") return reply([{ id: "child", full_name: "Minh Anh", grade: 7 }]);
    if (path.endsWith("/timetable/scan")) {
      scans++;
      return reply({ title: "Lịch đã quét", image_url: "", public_id: "test", slots });
    }
    if (path.endsWith("/timetable/apply")) {
      applies++;
      expect(route.request().postDataJSON().slots[0].subject_name).toBe("Toán đã sửa");
      if (failApply) return route.fulfill({ status: 503, headers, json: { detail: "Không lưu được lịch thử nghiệm" } });
      applied = true;
      await new Promise(resolve => setTimeout(resolve, 150));
      applyRespondedAt = Date.now();
      return reply({ success: true, count: 1 });
    }
    if (path.endsWith("/school-schedule")) {
      if (applied) await refreshGate;
      return reply(applied ? slots.map(slot => ({ ...slot, id: "saved", subject_name: "Toán đã sửa" })) : []);
    }
    if (path.endsWith("/timetable/image")) {
      if (applied) await refreshGate;
      return reply(null);
    }
    return reply([]);
  });
  await page.goto("/parent/timetable?student=child&tab=school-schedule");
  await page.getByRole("button", { name: /Nhập từ ảnh \(AI Scan\)/ }).click();
  const dialog = page.getByRole("dialog", { name: /Tải ảnh Thời Khóa Biểu/ });
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "timetable.png", mimeType: "image/png", buffer: Buffer.from("local scan fixture"),
  });
  await expect(dialog.locator('input[value="Toán"]')).toBeVisible();
  await dialog.locator('input[value="Toán"]').fill("Toán đã sửa");
  const apply = dialog.getByRole("button", { name: /Xác nhận & Áp dụng/ });
  await apply.click();
  await expect(page.getByText("Không lưu được lịch thử nghiệm", { exact: true })).toBeVisible();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('input[value="Toán đã sửa"]')).toBeVisible();
  failApply = false;
  try {
    await apply.click();
    // Refetch is blocked indefinitely: closing must depend only on the write.
    await expect(dialog).not.toBeVisible({ timeout: 3000 });
    console.log(`apply response -> modal hidden: ${Date.now() - applyRespondedAt} ms (refresh still blocked)`);
    expect(scans).toBe(1);
    expect(applies).toBe(2);
  } finally { releaseRefresh(); }
  await expect(page.locator(".schedule-slot-card").getByText("Toán đã sửa", { exact: true })).toBeVisible();
});
