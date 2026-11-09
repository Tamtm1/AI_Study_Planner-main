import { expect, test, type Page } from "@playwright/test";

async function setup(page: Page, failThursday = false) {
  const slots: Record<string, unknown>[] = [];
  const writes: number[] = [];
  await page.addInitScript(() => {
    localStorage.setItem("access_token", "test-token");
    localStorage.setItem("auth_user", JSON.stringify({ id: "parent", email: "parent@example.com", fullName: "Phụ huynh", role: "parent" }));
  });
  await page.route("**/api/v1/**", async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = { "access-control-allow-origin": process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173", "access-control-allow-credentials": "true" };
    const reply = (data: unknown, status = 200) => route.fulfill({ status, headers, json: { data } });
    if (request.method() === "OPTIONS") return reply({});
    if (path.endsWith("/auth/refresh")) return reply({ access_token: "test-token", token_type: "bearer" });
    if (path.endsWith("/auth/me")) return reply({ id: "parent", email: "parent@example.com", full_name: "Phụ huynh", role: "parent" });
    if (path === "/api/v1/students") return reply([{ id: "child", full_name: "Minh Anh", grade: 7 }]);
    if (path.endsWith("/subjects")) return reply([]);
    if (path.endsWith("/extra-classes")) {
      if (request.method() === "GET") return reply(slots);
      const data = request.postDataJSON();
      writes.push(data.weekday);
      if (failThursday && data.weekday === 3) {
        failThursday = false;
        return reply({}, 503);
      }
      const slot = { ...data, id: `slot-${data.weekday}` };
      slots.push(slot);
      return reply(slot);
    }
    if (request.method() === "PUT" && path.endsWith("/extra-classes/slot-0")) {
      Object.assign(slots.find(slot => slot.id === "slot-0")!, request.postDataJSON());
      return reply(slots[0]);
    }
    return reply([]);
  });
  await page.goto("/parent/timetable?student=child&tab=extra-classes");
  await page.getByRole("button", { name: /Thêm thủ công/ }).click();
  const dialog = page.getByRole("dialog", { name: "Thêm lớp học thêm" });
  await expect(dialog).toBeVisible();
  return { dialog, slots, writes };
}

test("select multiple days, validate empty selection and edit one class", async ({ page }) => {
  const { dialog, slots, writes } = await setup(page);
  await dialog.getByRole("checkbox", { name: "Thứ Hai", exact: true }).uncheck();
  await dialog.getByLabel("Giờ bắt đầu", { exact: true }).fill("18:00");
  await dialog.getByLabel("Giờ kết thúc", { exact: true }).fill("19:30");
  await dialog.getByLabel("Tên môn / lớp").fill("Toán");
  await dialog.getByRole("button", { name: "Đồng ý", exact: true }).click();
  await expect(dialog.getByText("Chọn ít nhất một thứ trong tuần", { exact: true })).toBeVisible();
  expect(writes).toEqual([]);
  await dialog.getByRole("checkbox", { name: "Thứ Hai", exact: true }).check();
  await dialog.getByRole("checkbox", { name: "Thứ Năm", exact: true }).check();
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await dialog.getByRole("button", { name: "Đồng ý", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  expect(writes).toEqual([0, 3]);
  expect(slots.map(slot => [slot.weekday, slot.subject_name, slot.start_time, slot.end_time])).toEqual([
    [0, "Toán", "18:00", "19:30"], [3, "Toán", "18:00", "19:30"],
  ]);
  await page.locator(".schedule-slot-card").first().getByRole("button").first().click();
  const edit = page.getByRole("dialog", { name: "Sửa lớp học thêm" });
  await expect(edit.getByRole("checkbox")).toHaveCount(0);
  await edit.getByLabel("Giờ kết thúc", { exact: true }).fill("20:00");
  await edit.getByRole("button", { name: "Đồng ý", exact: true }).click();
  await expect(edit).not.toBeVisible();
  expect(slots.map(slot => slot.end_time)).toEqual(["20:00", "19:30"]);
});

test("partial failure keeps only failed days selected for retry", async ({ page }) => {
  const { dialog, writes } = await setup(page, true);
  await dialog.getByRole("checkbox", { name: "Thứ Năm", exact: true }).check();
  await dialog.getByLabel("Giờ bắt đầu", { exact: true }).fill("18:00");
  await dialog.getByLabel("Giờ kết thúc", { exact: true }).fill("19:30");
  await dialog.getByLabel("Tên môn / lớp").fill("Toán");
  await dialog.getByRole("button", { name: "Đồng ý", exact: true }).click();
  await expect(dialog.getByText("Đã thêm 1 lịch. Chưa lưu được: Thứ Năm.", { exact: true })).toBeVisible();
  await expect(dialog.getByRole("checkbox", { name: "Thứ Hai", exact: true })).not.toBeChecked();
  await expect(dialog.getByRole("checkbox", { name: "Thứ Năm", exact: true })).toBeChecked();
  await dialog.getByRole("button", { name: "Đồng ý", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  expect(writes).toEqual([0, 3, 3]);
});
