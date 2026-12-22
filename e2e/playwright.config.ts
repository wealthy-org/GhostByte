import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  outputDir: "../test-results",
  globalSetup: "./chain.ts",
  timeout: 90_000,
  expect: { timeout: 30_000 },
  use: { baseURL: "http://localhost:3200", trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: [
    { command: "pnpm --filter @ghostbyte/api start", cwd: "..", port: 4200, reuseExistingServer: false },
    { command: "pnpm --filter @ghostbyte/web exec next start -p 3200", cwd: "..", port: 3200, reuseExistingServer: false },
  ],
});
