import type { Store } from "@ghostbyte/db";
import type { Telegram } from "./telegram";

export type Update = { message?: { text?: string; date?: number; chat?: { id?: number; type?: string } } };

const HELP = "GHOSTBYTE alerts.\n/status: see which tokens are watched\n/stop: turn alerts off\nTo connect, open the Alerts page on the site and press Connect Telegram.";

/** Answers one message as soon as Telegram delivers it. */
export async function handleUpdate(store: Store, telegram: Telegram, update: Update) {
  const { message } = update;
  if (!message?.text || message.chat?.type !== "private" || message.chat.id === undefined) return;
  const chatId = String(message.chat.id);
  const [command = "", code] = message.text.trim().split(/\s+/);
  const reply = (text: string) => telegram.send(chatId, text).catch(() => false);

  if (command === "/stop") {
    await store.unlinkChat(chatId, (message.date ?? 0) * 1000);
    await reply("Disconnected. You will not get more alerts here.");
  } else if (command === "/start" && code && /^[\w-]{8,64}$/.test(code)) {
    await store.claimLinkCode(code, chatId);
    await reply("Almost done. Go back to GHOSTBYTE: it connects in a few seconds. If nothing happens, press \"I pressed Start\".");
  } else if (command === "/status") {
    const watches = await store.watchesForChat(chatId);
    await reply(watches.length ? `Watching:\n${watches.map((w) => `${w.name} ${w.token}`).join("\n")}` : "Nothing is being watched from this chat.");
  } else await reply(HELP);
}
