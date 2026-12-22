// Usage: WATCH_ADDRESSES=0x...,0x... pnpm alerts:worker
import { isAddress } from "viem";
import { scanToken } from "@ghostbyte/scanner/scan";
import type { Snapshot } from "@ghostbyte/shared/types";
import { detectChanges, snapshotOf } from "./detect";

try { process.loadEnvFile(new URL("../../../.env", import.meta.url)); } catch { /* optional */ }
const addresses = (process.env.WATCH_ADDRESSES ?? "").split(",").map((a) => a.trim()).filter((a) => isAddress(a)).slice(0, 10);
if (!addresses.length) { console.log("Set WATCH_ADDRESSES to one or more token addresses."); process.exit(0); }

const seen = new Map<string, Snapshot>();
async function tick() {
  for (const address of addresses) {
    try {
      const report = await scanToken(address as `0x${string}`);
      const next = snapshotOf(report);
      const before = seen.get(address);
      if (before) detectChanges(address, report.token.symbol ?? address, before, next).forEach((a) => console.log(a.time, a.message));
      else console.log(`Watching ${report.token.symbol ?? address} at block ${next.block}`);
      seen.set(address, next);
    } catch (error) { console.error(address, (error as Error).message); }
  }
  setTimeout(tick, 120_000);
}
void tick();
