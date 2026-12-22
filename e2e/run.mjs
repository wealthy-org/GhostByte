// Builds the app against a local chain, then runs the browser tests. Rebuild with `pnpm build` afterwards.
import { spawnSync } from "node:child_process";

const env = {
  ...process.env,
  NEXT_PUBLIC_RPC_URL: "http://127.0.0.1:8600",
  // First contract of the first local account, so it is the same on every run.
  NEXT_PUBLIC_FACTORY_ADDRESS: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  FACTORY_DEPLOY_BLOCK: "0",
  // The next three contracts of the same account, deployed by e2e/chain.ts.
  NEXT_PUBLIC_VAULT_ADDRESS: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
  NEXT_PUBLIC_LOGOS_ADDRESS: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
  NEXT_PUBLIC_COMMUNITY_ADDRESS: "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9",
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
