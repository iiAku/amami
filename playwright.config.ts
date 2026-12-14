import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

import { defineConfig, devices } from "@playwright/test";

// Specs read E2E_* variables from .env (never exposed to the app bundle).
if (existsSync(".env")) {
  loadEnvFile(".env");
}

const BASE_URL = "http://127.0.0.1:3000";

export default defineConfig({
  testDir: "e2e/specs",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  expect: { timeout: 10_000 },
  projects: [
    {
      name: "browser",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npx vite --host 127.0.0.1 --port 3000 --strictPort",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
  },
});
