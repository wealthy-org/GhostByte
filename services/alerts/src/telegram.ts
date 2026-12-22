export type Incoming = { chatId: string; text: string; sentAt: number };

/** Minimal Telegram Bot API client. Errors never include the URL, because it contains the bot token. */
export function createTelegram(token: string, request: typeof fetch = fetch) {
  async function call<T>(method: string, body: object = {}) {
    const res = await request(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
    }).catch(() => { throw new Error(`Telegram ${method} could not be reached.`); });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: T };
    return { ok: res.ok && data.ok === true, status: res.status, result: data.result as T };
  }
  async function required<T>(method: string, body?: object) {
    const reply = await call<T>(method, body);
    if (!reply.ok) throw new Error(`Telegram ${method} failed (${reply.status}).`);
    return reply.result;
  }
  let name: string | undefined;

  return {
    botName: async () => (name ??= (await required<{ username: string }>("getMe")).username),
    /** The latest private messages sent to the bot. */
    async messages(): Promise<Incoming[]> {
      type Update = { message?: { text?: string; date: number; chat: { id: number; type: string } } };
      const updates = await required<Update[]>("getUpdates", { offset: -100, timeout: 0, allowed_updates: ["message"] });
      return updates.flatMap(({ message }) =>
        message?.text && message.chat.type === "private" ? [{ chatId: String(message.chat.id), text: message.text.trim(), sentAt: message.date * 1000 }] : []);
    },
    /** Returns false when the user has blocked the bot. */
    async send(chatId: string, text: string) {
      const reply = await call("sendMessage", { chat_id: chatId, text, disable_web_page_preview: true });
      if (reply.ok) return true;
      if (reply.status === 403) return false;
      throw new Error(`Telegram sendMessage failed (${reply.status}).`);
    },
  };
}
export type Telegram = ReturnType<typeof createTelegram>;
