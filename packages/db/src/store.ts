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
