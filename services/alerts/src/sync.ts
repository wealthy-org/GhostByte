import type { Store } from "@ghostbyte/db";
import type { Telegram } from "./telegram";

/** Applies every /start and /stop sent to the bot since the last call, so none are lost on a busy day. */
export async function syncTelegram(store: Store, telegram: Telegram, maxPages = 20) {
  let offset = await store.telegramOffset();
  for (let page = 0; page < maxPages; page++) {
    const { messages, next, full } = await telegram.updates(offset);
    for (const m of messages) {
      if (m.text === "/stop") await store.unlinkChat(m.chatId, m.sentAt);
      const code = m.text.match(/^\/start ([\w-]{8,64})$/)?.[1];
      if (code) await store.claimLinkCode(code, m.chatId);
    }
    if (next > offset) await store.saveTelegramOffset(next);
    offset = next;
    if (!full) return;
  }
}
