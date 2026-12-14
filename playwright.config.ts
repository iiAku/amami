import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

import { defineConfig, devices } from "@playwright/test";

// Specs read E2E_* variables from .env (never exposed to the app bundle).
if (existsSync(".env")) {
  loadEnvFile(".env");
}

const BASE_URL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "test/e2e/specs",
  globalSetup: "./test/e2e/chain-setup.ts",
  fullyParallel: true,
  // All chain specs share the same wallet account (and its operation counter).
  workers: 1,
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
    // Dedicated port and instance so a running `npm run dev` is never reused.
    // Serves the production build (same artifact users run) via `vite preview`.
    command:
      "npm run build && npx vite preview --host 127.0.0.1 --port 3100 --strictPort",
    url: BASE_URL,
    reuseExistingServer: false,
  },
});
