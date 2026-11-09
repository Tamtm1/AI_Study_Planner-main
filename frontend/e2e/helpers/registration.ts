import { expect, test, type Page } from "@playwright/test";

export async function registerParent(page: Page, email: string, fullName = "Phụ huynh E2E") {
  const events: Array<{ method: string; path: string; status?: number; failure?: string }> = [];
  const onResponse = (response: import("@playwright/test").Response) => {
    const path = new URL(response.url()).pathname;
    if (path.startsWith("/api/v1/auth/")) events.push({ method: response.request().method(), path, status: response.status() });
  };
  const onFailure = (request: import("@playwright/test").Request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/v1/auth/")) events.push({ method: request.method(), path, failure: request.failure()?.errorText });
  };
  page.on("response", onResponse);
  page.on("requestfailed", onFailure);
  try {
    await page.goto("/register");
    await page.getByLabel("Họ và tên").fill(fullName);
    await page.getByLabel("Địa chỉ Email").fill(email);
    const password = page.getByLabel("Mật khẩu");
    await password.fill("Test1234!");
    await expect(page.getByLabel("Họ và tên")).toHaveValue(fullName);
    await expect(page.getByLabel("Địa chỉ Email")).toHaveValue(email);
    await expect(password).toHaveValue("Test1234!");
    await password.blur();
    const [registered] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === "/api/v1/auth/register"
        && response.request().method() === "POST", { timeout: 10_000 }),
      page.getByRole("button", { name: "Tạo tài khoản phụ huynh" }).click(),
    ]);
    expect(registered.status(), "The registration API must create the account before dashboard navigation").toBe(201);
    await expect(page).toHaveURL(/\/parent\/dashboard$/);
    return registered;
  } catch (error) {
    // No request/response bodies, email, password, headers or tokens in this artifact.
    const alerts = await page.locator('[role="alert"], .ant-form-item-explain-error').allTextContents().catch(() => []);
    await test.info().attach("registration-diagnostics", {
      body: JSON.stringify({ path: new URL(page.url()).pathname, events, alerts }, null, 2),
      contentType: "application/json",
    });
    throw error;
  } finally {
    page.off("response", onResponse);
    page.off("requestfailed", onFailure);
  }
}
