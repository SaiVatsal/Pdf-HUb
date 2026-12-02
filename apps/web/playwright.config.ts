import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45000,
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:3114",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_EXECUTABLE || undefined,
    },
  },
  webServer: {
    command: "npm run start -- --listen tcp://127.0.0.1:3114",
    url: "http://127.0.0.1:3114",
    reuseExistingServer: false,
    timeout: 60000,
  },
});
