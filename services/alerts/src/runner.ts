import type { Store } from "@ghostbyte/db";
import type { ScanReport } from "@ghostbyte/scanner/scan";
import type { Snapshot } from "@ghostbyte/shared/types";
import { detectChanges, snapshotOf } from "./detect";
import { syncTelegram } from "./sync";
import type { Telegram } from "./telegram";
import type { Transfer } from "./transfers";

/** Token names come from the chain, so strip anything Telegram could turn into a link or a new line. */
export const safeName = (name: string) => name.replace(/[^\p{L}\p{N} _$-]/gu, "").trim().slice(0, 40) || "Token";

const short = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`;

/** Our Telegram errors hold only a method and status. Other errors may hold secrets, so they stay in the server log. */
export const publicReason = (error: unknown) =>
  error instanceof Error && error.message.startsWith("Telegram ") ? error.message : "Something went wrong on our side. Try again later.";

type Options = {
  store: Store;
  telegram: Telegram;
  scan: (token: `0x${string}`) => Promise<ScanReport>;
  siteUrl?: string;
  transfers?: (token: `0x${string}`, from: bigint, to: bigint, supply: bigint) => Promise<Transfer[]>;
  limit?: number;
  budgetMs?: number;
};

/** One pass over the watchlists. Stops early to stay inside a serverless time limit. */
export async function runAlerts({ store, telegram, scan, siteUrl, transfers, limit = 30, budgetMs = 20_000 }: Options) {
  const started = Date.now();
  // Reading /stop must not block alerts. Unread messages stay with Telegram for the next pass.
  let warning: string | undefined;
  try {
    await syncTelegram(store, telegram);
  } catch (error) {
    // Telegram refuses polling while a webhook is set. The webhook then does this job, so it is no problem.
    if (!(await telegram.webhookUrl().catch(() => ""))) {
      warning = publicReason(error);
      console.error("Could not process /stop messages:", (error as Error).message);
    }
  }

  const reports = new Map<string, Promise<ScanReport>>();
  const result = { checked: 0, sent: 0, failed: 0 };
  for (const watch of await store.dueWatches<Snapshot>(limit)) {
    if (Date.now() - started > budgetMs) break;
    try {
      if (!reports.has(watch.token)) reports.set(watch.token, scan(watch.token as `0x${string}`));
      const next = snapshotOf(await reports.get(watch.token)!);
      const changes = detectChanges(watch.token, watch.name, watch.snapshot, next);
      const supply = BigInt(next.supply ?? "0");
      const large = transfers ? await transfers(watch.token as `0x${string}`, BigInt(watch.snapshot.block) + 1n, BigInt(next.block), supply) : [];
      const lines = [
        ...changes.map((c) => c.message),
        ...large.slice(0, 3).map((t) => `${watch.name}: Large transfer of ${Number((t.value * 10_000n) / supply) / 100}% of supply, ${short(t.from)} to ${short(t.to)} (block ${t.block})`),
        ...(large.length > 3 ? [`and ${large.length - 3} more large transfer(s).`] : []),
      ];
      if (lines.length) {
        const text = [
          "GHOSTBYTE alert (Robinhood Chain mainnet)",
          ...lines,
          watch.token,
          ...(siteUrl ? [`${siteUrl}/app/scanner?address=${watch.token}`] : []),
          "Send /stop to turn alerts off.",
        ].join("\n");
        if (await telegram.send(watch.chat_id, text)) result.sent++;
        else await store.unlink(watch.wallet);
      }
      await store.markChecked(watch.wallet, watch.token, next);
      result.checked++;
    } catch (error) {
      // An address without contract code (for example an old test address) cannot be checked, so it is not a failure.
      const noContract = /No contract code/.test((error as Error).message);
      if (!noContract) result.failed++;
      // The old snapshot stays, so the change is reported on a later pass.
      console.error(noContract ? "Alert skipped, no contract:" : "Alert check failed:", watch.token, (error as Error).message);
      await store.markChecked(watch.wallet, watch.token).catch(() => {});
    }
  }
  return warning ? { ...result, warning } : result;
}
