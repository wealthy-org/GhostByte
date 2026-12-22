import type { Store } from "@ghostbyte/db";
import type { ScanReport } from "@ghostbyte/scanner/scan";
import type { Snapshot } from "@ghostbyte/shared/types";
import { detectChanges, snapshotOf } from "./detect";
import type { Telegram } from "./telegram";

/** Token names come from the chain, so strip anything Telegram could turn into a link or a new line. */
export const safeName = (name: string) => name.replace(/[^\p{L}\p{N} _$-]/gu, "").trim().slice(0, 40) || "Token";

type Options = {
  store: Store;
  telegram: Telegram;
  scan: (token: `0x${string}`) => Promise<ScanReport>;
  siteUrl?: string;
  limit?: number;
  budgetMs?: number;
};

/** One pass over the watchlists. Stops early to stay inside a serverless time limit. */
export async function runAlerts({ store, telegram, scan, siteUrl, limit = 30, budgetMs = 20_000 }: Options) {
  const started = Date.now();
  for (const m of await telegram.messages()) if (m.text === "/stop") await store.unlinkChat(m.chatId, m.sentAt);

  const reports = new Map<string, Promise<ScanReport>>();
  const result = { checked: 0, sent: 0, failed: 0 };
  for (const watch of await store.dueWatches<Snapshot>(limit)) {
    if (Date.now() - started > budgetMs) break;
    try {
      if (!reports.has(watch.token)) reports.set(watch.token, scan(watch.token as `0x${string}`));
      const next = snapshotOf(await reports.get(watch.token)!);
      const changes = detectChanges(watch.token, watch.name, watch.snapshot, next);
      if (changes.length) {
        const text = [
          "GHOSTBYTE alert (Robinhood Chain Testnet)",
          ...changes.map((c) => c.message),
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
      // The old snapshot stays, so the change is reported on a later pass.
      result.failed++;
      console.error("Alert check failed:", watch.token, (error as Error).message);
      await store.markChecked(watch.wallet, watch.token).catch(() => {});
    }
  }
  return result;
}
