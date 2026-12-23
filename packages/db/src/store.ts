import { SCHEMA } from "./schema";

export type Statement = [text: string, params?: unknown[]];
export type Database = {
  query<T>(text: string, params?: unknown[]): Promise<T[]>;
  /** Runs every statement, or none of them. */
  transaction(statements: Statement[]): Promise<void>;
};
export type StoredEvent = { id: string; blockNumber: bigint };

export function createStore(db: Database) {
  let ready: Promise<void> | null = null;
  const migrate = () =>
    (ready ??= db.transaction(SCHEMA.map((text): Statement => [text])).catch((error) => {
      ready = null;
      throw error;
    }));

  return {
    async ping() {
      await migrate();
      await db.query("select 1");
    },

    /** Index state for one factory, or null when it has never been saved. */
    launchIndex<T extends StoredEvent>(factory: string) {
      const key = factory.toLowerCase();
      return {
        async load(): Promise<{ cursor: bigint; events: T[] } | null> {
          await migrate();
          const [row] = await db.query<{ block_number: string }>("select block_number::text from index_cursors where factory = $1", [key]);
          if (!row) return null;
          const rows = await db.query<{ block_number: string; data: object }>(
            "select block_number::text, data from launches where factory = $1 order by block_number desc", [key]);
          return { cursor: BigInt(row.block_number), events: rows.map((r) => ({ ...r.data, blockNumber: BigInt(r.block_number) }) as T) };
        },
        /** Replaces everything from block `from`, so reorganised blocks do not leave stale rows. */
        async save(from: bigint, events: T[], cursor: bigint) {
          await migrate();
          await db.transaction([
            ["delete from launches where factory = $1 and block_number >= $2", [key, from.toString()]],
            ...events.map(({ blockNumber, ...data }): Statement => [
              `insert into launches (factory, id, block_number, data) values ($1, $2, $3, $4)
               on conflict (factory, id) do update set block_number = excluded.block_number, data = excluded.data`,
              [key, data.id, blockNumber.toString(), JSON.stringify(data)],
            ]),
            [`insert into index_cursors (factory, block_number) values ($1, $2)
              on conflict (factory) do update set block_number = excluded.block_number`, [key, cursor.toString()]],
          ]);
        },
      };
    },

    /** One pending sign-in challenge per wallet. */
    async saveNonce(wallet: string, message: string, expires: number) {
      await migrate();
      await db.query(
        "insert into auth_nonces (wallet, message, expires) values ($1, $2, $3) on conflict (wallet) do update set message = excluded.message, expires = excluded.expires",
        [wallet.toLowerCase(), message, expires]);
    },
    /** Reads and removes the challenge, so it works only once. */
    async takeNonce(wallet: string): Promise<{ message: string; expires: number } | null> {
      await migrate();
      const [row] = await db.query<{ message: string; expires: string }>("delete from auth_nonces where wallet = $1 returning message, expires::text", [wallet.toLowerCase()]);
      return row ? { message: row.message, expires: Number(row.expires) } : null;
    },

    async createLinkCode(code: string, wallet: string, expires: number) {
      await migrate();
      await db.transaction([
        ["delete from link_codes where wallet = $1 or expires < $2", [wallet.toLowerCase(), Date.now()]],
        ["insert into link_codes (code, wallet, expires) values ($1, $2, $3)", [code, wallet.toLowerCase(), expires]],
      ]);
    },
    async hasLinkCode(code: string, wallet: string) {
      await migrate();
      const rows = await db.query("select 1 from link_codes where code = $1 and wallet = $2 and expires > $3", [code, wallet.toLowerCase(), Date.now()]);
      return rows.length > 0;
    },
    /** Remembers which chat sent /start with this code. */
    async claimLinkCode(code: string, chatId: string) {
      await migrate();
      await db.query("update link_codes set chat_id = $2 where code = $1 and expires > $3", [code, chatId, Date.now()]);
    },
    async linkCodeChat(code: string, wallet: string): Promise<string | null> {
      await migrate();
      const [row] = await db.query<{ chat_id: string | null }>("select chat_id from link_codes where code = $1 and wallet = $2 and expires > $3", [code, wallet.toLowerCase(), Date.now()]);
      return row?.chat_id ?? null;
    },
    async watchesForChat(chatId: string): Promise<{ name: string; token: string }[]> {
      await migrate();
      return db.query("select w.name, w.token from watches w join telegram_links l on l.wallet = w.wallet where l.chat_id = $1 order by w.name, w.token limit 50", [chatId]);
    },
    async telegramOffset(): Promise<number> {
      await migrate();
      const [row] = await db.query<{ next_update: string }>("select next_update::text from telegram_offset where id = 1");
      return Number(row?.next_update ?? 0);
    },
    async saveTelegramOffset(next: number) {
      await migrate();
      await db.query("insert into telegram_offset (id, next_update) values (1, $1) on conflict (id) do update set next_update = excluded.next_update", [next]);
    },

    async link(wallet: string, chatId: string) {
      await migrate();
      await db.transaction([
        ["insert into telegram_links (wallet, chat_id, linked_at) values ($1, $2, $3) on conflict (wallet) do update set chat_id = excluded.chat_id, linked_at = excluded.linked_at", [wallet.toLowerCase(), chatId, Date.now()]],
        ["delete from link_codes where wallet = $1", [wallet.toLowerCase()]],
      ]);
    },
    async chatFor(wallet: string): Promise<string | null> {
      await migrate();
      const [row] = await db.query<{ chat_id: string }>("select chat_id from telegram_links where wallet = $1", [wallet.toLowerCase()]);
      return row?.chat_id ?? null;
    },
    async unlink(wallet: string) {
      await migrate();
      await db.query("delete from telegram_links where wallet = $1", [wallet.toLowerCase()]);
    },
    /** Applies a /stop sent at `sentAt`. Links made after that message are kept. */
    async unlinkChat(chatId: string, sentAt: number) {
      await migrate();
      await db.query("delete from telegram_links where chat_id = $1 and linked_at < $2", [chatId, sentAt]);
    },

    /** Removes everything stored about one wallet. */
    async deleteWallet(wallet: string) {
      await migrate();
      await db.transaction(["progress", "watches", "telegram_links", "link_codes", "auth_nonces"].map((table): Statement => [`delete from ${table} where wallet = $1`, [wallet.toLowerCase()]]));
    },

    async listWatches<T>(wallet: string): Promise<{ token: string; name: string; snapshot: T }[]> {
      await migrate();
      return db.query("select token, name, snapshot from watches where wallet = $1 order by name, token", [wallet.toLowerCase()]);
    },
    async saveWatch(wallet: string, token: string, name: string, snapshot: object) {
      await migrate();
      await db.query(
        "insert into watches (wallet, token, name, snapshot) values ($1, $2, $3, $4) on conflict (wallet, token) do nothing",
        [wallet.toLowerCase(), token.toLowerCase(), name, JSON.stringify(snapshot)]);
    },
    async removeWatch(wallet: string, token: string) {
      await migrate();
      await db.query("delete from watches where wallet = $1 and token = $2", [wallet.toLowerCase(), token.toLowerCase()]);
    },
    /** Watches that have a linked chat, least recently checked first. */
    async dueWatches<T>(limit: number): Promise<{ wallet: string; token: string; name: string; snapshot: T; chat_id: string }[]> {
      await migrate();
      return db.query(
        "select w.wallet, w.token, w.name, w.snapshot, l.chat_id from watches w join telegram_links l on l.wallet = w.wallet order by w.checked_at, w.wallet, w.token limit $1",
        [limit]);
    },
    /** Records a check. The snapshot changes only when one is given. */
    async markChecked(wallet: string, token: string, snapshot?: object) {
      await migrate();
      await db.query("update watches set checked_at = $3, snapshot = coalesce($4::jsonb, snapshot) where wallet = $1 and token = $2",
        [wallet, token, Date.now(), snapshot ? JSON.stringify(snapshot) : null]);
    },

    async addProgress(wallet: string, kind: string, ref: string) {
      await migrate();
      // A cap per kind keeps one wallet from filling the table.
      await db.query(
        "insert into progress (wallet, kind, ref) select $1, $2, $3 where (select count(*) from progress where wallet = $1 and kind = $2) < 100 on conflict do nothing",
        [wallet.toLowerCase(), kind, ref.toLowerCase()]);
    },
    async listProgress(wallet: string): Promise<{ kind: string; ref: string }[]> {
      await migrate();
      return db.query("select kind, ref from progress where wallet = $1 order by kind, ref", [wallet.toLowerCase()]);
    },

    /** Counts one request and returns the total in the current window. */
    async hit(key: string, windowMs: number): Promise<number> {
      await migrate();
      const now = Date.now();
      if (Math.random() < 0.01) await db.query("delete from rate_hits where reset < $1", [now]);
      const [row] = await db.query<{ count: number }>(
        `insert into rate_hits (key, count, reset) values ($1, 1, $2) on conflict (key) do update set
           count = case when rate_hits.reset < $3 then 1 else rate_hits.count + 1 end,
           reset = case when rate_hits.reset < $3 then $2 else rate_hits.reset end
         returning count`,
        [key, now + windowMs, now]);
      return Number(row!.count);
    },

    async saveReport(id: string, report: object) {
      await migrate();
      await db.query("insert into scan_reports (id, report) values ($1, $2) on conflict (id) do update set report = excluded.report", [id.toLowerCase(), JSON.stringify(report)]);
    },
    async findReport<T>(id: string): Promise<T | null> {
      await migrate();
      const [row] = await db.query<{ report: T }>("select report from scan_reports where id = $1", [id.toLowerCase()]);
      return row?.report ?? null;
    },
  };
}
export type Store = ReturnType<typeof createStore>;
