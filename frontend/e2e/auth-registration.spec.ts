import { expect, test } from "@playwright/test";
import { registerParent } from "./helpers/registration";

test("registration recovers a lost profile read without creating the account twice", async ({ page }) => {
  let registrations = 0, profileReads = 0;
  await page.route("**/api/v1/auth/register", async route => { registrations++; await route.continue(); });
  await page.route("**/api/v1/auth/me", async route => {
    if (++profileReads === 1) await route.abort("connectionfailed");
    else await route.continue();
  });
  const email = `registration-recovery-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await registerParent(page, email);
  await expect(page.getByRole("heading", { name: "Tổng quan học tập" })).toBeVisible();
  expect(registrations).toBe(1);
  expect(profileReads).toBe(2);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Tổng quan học tập" })).toBeVisible();
  expect(profileReads).toBe(3);
  expect(registrations).toBe(1);
});

test("an unavailable profile explains that the account exists and lets the parent log in", async ({ page }) => {
  let registrations = 0, profileReads = 0, profileUnavailable = true;
  await page.route("**/api/v1/auth/register", async route => { registrations++; await route.continue(); });
  await page.route("**/api/v1/auth/me", async route => {
    profileReads++;
    if (profileUnavailable) await route.abort("connectionfailed");
    else await route.continue();
  });
  const email = `registration-profile-offline-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Họ và tên").fill("Phụ huynh phục hồi kết nối");
  await page.getByLabel("Địa chỉ Email").fill(email);
  await page.getByLabel("Mật khẩu").fill("Test1234!");
  await page.getByLabel("Mật khẩu").blur();
  const [registered] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === "/api/v1/auth/register"
      && response.request().method() === "POST"),
    page.getByRole("button", { name: "Tạo tài khoản phụ huynh" }).click(),
  ]);
  expect(registered.status()).toBe(201);
  await expect(page.locator(".auth-form-content").getByRole("alert")).toContainText("Tài khoản đã được tạo");
  await expect(page.getByRole("button", { name: "Tạo tài khoản phụ huynh" })).toBeDisabled();
  await expect(page).toHaveURL(/\/register$/);
  expect(profileReads).toBe(2);
  expect(registrations).toBe(1);

  profileUnavailable = false;
  await page.getByRole("link", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Đăng nhập", exact: true })).toBeVisible();
  await page.getByLabel("Địa chỉ Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Test1234!");
  await page.getByRole("button", { name: "Đăng Nhập Ngay" }).click();
  await expect(page).toHaveURL(/\/parent\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Tổng quan học tập" })).toBeVisible();
  expect(profileReads).toBe(3);
  expect(registrations).toBe(1);
});
