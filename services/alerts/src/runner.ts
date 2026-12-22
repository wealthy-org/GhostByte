import type { Store } from "@ghostbyte/db";
import type { ScanReport } from "@ghostbyte/scanner/scan";
import type { Snapshot } from "@ghostbyte/shared/types";
import { detectChanges, snapshotOf } from "./detect";
import type { Telegram } from "./telegram";

/** Token names come from the chain, so strip anything Telegram could turn into a link or a new line. */
export const safeName = (name: string) => name.replace(/[^\p{L}\p{N} _$-]/gu, "").trim().slice(0, 40) || "Token";

/** Our Telegram errors hold only a method and status. Other errors may hold secrets, so they stay in the server log. */
export const publicReason = (error: unknown) =>
  error instanceof Error && error.message.startsWith("Telegram ") ? error.message : "Database query failed. See the server log.";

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
  // Reading /stop must not block alerts. The messages are read again on the next pass.
  let warning: string | undefined;
  try {
    for (const m of await telegram.messages()) if (m.text === "/stop") await store.unlinkChat(m.chatId, m.sentAt);
  } catch (error) {
    warning = publicReason(error);
    console.error("Could not process /stop messages:", (error as Error).message);
  }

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
  return warning ? { ...result, warning } : result;
}
