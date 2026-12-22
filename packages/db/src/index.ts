import { neon } from "@neondatabase/serverless";
import { createStore, type Database, type Store } from "./store";

export * from "./store";

function neonDatabase(url: string): Database {
  const sql = neon(url);
  return {
    query: async <T>(text: string, params: unknown[] = []) => (await sql.query(text, params)) as T[],
    transaction: async (statements) => {
      await sql.transaction(statements.map(([text, params = []]) => sql.query(text, params)));
    },
  };
}

let store: Store | null | undefined;
/** The Neon store, or null when DATABASE_URL is not set. Server side only. */
export function getStore(): Store | null {
  if (store === undefined) store = process.env.DATABASE_URL ? createStore(neonDatabase(process.env.DATABASE_URL)) : null;
  return store;
}
