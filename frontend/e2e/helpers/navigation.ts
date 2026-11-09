import { expect, test, type Page } from "@playwright/test";

export async function selectNavigationTab(page: Page, name: string, controlName: "Phần thiết lập" | "Loại lịch") {
  await test.step(`Chuyển ${controlName.toLowerCase()}: ${name}`, async () => {
    const mobile = await page.evaluate(() => window.matchMedia("(max-width: 767px)").matches);
    if (mobile) {
      const control = page.getByRole("combobox", { name: controlName, exact: true });
      await control.selectOption({ label: name }, { timeout: 10_000 });
      await expect(control.locator("option:checked")).toHaveText(name);
    } else {
      const tab = page.getByRole("tab", { name, exact: true });
      await tab.click({ timeout: 10_000 });
      await expect(tab).toHaveAttribute("aria-selected", "true");
    }
    await expect(page.getByRole("tabpanel", { name, exact: true })).toBeVisible();
  });
}
