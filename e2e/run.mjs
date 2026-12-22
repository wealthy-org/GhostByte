// Builds the app against a local chain, then runs the browser tests. Rebuild with `pnpm build` afterwards.
import { spawnSync } from "node:child_process";

const env = {
  ...process.env,
  NEXT_PUBLIC_RPC_URL: "http://127.0.0.1:8600",
  // First contract of the first local account, so it is the same on every run.
  NEXT_PUBLIC_FACTORY_ADDRESS: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  FACTORY_DEPLOY_BLOCK: "0",
  API_PORT: "4200",
  API_URL: "http://127.0.0.1:4200",
  // Empty values win over .env, so tests never touch the real database or bot.
  DATABASE_URL: "",
  TELEGRAM_BOT_TOKEN: "",
};
for (const command of ["pnpm build", "pnpm exec playwright test -c e2e/playwright.config.ts"]) {
  const { status } = spawnSync(command, { stdio: "inherit", env, shell: true });
  if (status !== 0) process.exit(status ?? 1);
}
