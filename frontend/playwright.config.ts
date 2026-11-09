import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173";
const serverMode = process.env.E2E_SERVER_MODE === "preview" ? "preview" : "dev";

export default defineConfig({
  testDir: "./e2e",
  timeout: 120_000,
  workers: 1,
  reporter: [["list"], ["json", { outputFile: process.env.E2E_REPORT_PATH ?? "test-results/results.json" }]],
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: 10_000,
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], launchOptions: process.env.E2E_CHROME_PATH ? { executablePath: process.env.E2E_CHROME_PATH } : undefined } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"], launchOptions: process.env.E2E_CHROME_PATH ? { executablePath: process.env.E2E_CHROME_PATH } : undefined } },
    ...(process.env.E2E_CROSS_BROWSER === "true" ? [
      { name: "desktop-firefox", use: { ...devices["Desktop Firefox"] } },
      { name: "desktop-webkit", use: { ...devices["Desktop Safari"] } },
      { name: "mobile-webkit", use: { ...devices["iPhone 13"] } },
    ] : []),
  ],
  webServer: {
    command: `npm run ${serverMode} -- --host 127.0.0.1 --port ${new URL(baseURL).port || "5173"} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    env: { VITE_API_BASE_URL: process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000" },
  },
});
