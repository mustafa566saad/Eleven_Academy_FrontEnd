import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  outputDir: ".next/test-results",
  workers: 2,
  timeout: 60000,
  expect: { timeout: 15000 },
  use: {
    baseURL: "http://127.0.0.1:3001",
    channel: process.env.PW_CHANNEL || "chrome",
    serviceWorkers: "block",
  },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3001",
    url: "http://127.0.0.1:3001/en/login",
    reuseExistingServer: true,
    timeout: 120000,
  },
});
