import { defineConfig } from "vitest/config";

export default defineConfig({
  css: { postcss: {} },
  test: { include: ["apps/api/test/**/*.test.ts", "services/*/test/**/*.test.ts", "contracts/test/**/*.test.ts"], testTimeout: 30_000, hookTimeout: 30_000 },
});
