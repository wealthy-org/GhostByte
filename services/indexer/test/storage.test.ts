import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createIndexer } from "../src/indexer";
import { createStore, type Store } from "@ghostbyte/db";

type Event = { id: string; blockNumber: bigint; name: string };
let store: Store;

beforeAll(() => {
  const pg = new PGlite();
  store = createStore({
    query: async <T>(text: string, params: unknown[] = []) => (await pg.query<T>(text, params)).rows,
    transaction: async (statements) => {
      await pg.transaction(async (tx) => { for (const [text, params = []] of statements) await tx.query(text, params); });
    },
  });
});

const chain = (events: Event[], head: bigint, reads: [bigint, bigint][] = []) => ({
  head: async () => head,
  events: async (from: bigint, to: bigint) => {
    reads.push([from, to]);
    return events.filter((e) => e.blockNumber >= from && e.blockNumber <= to);
  },
});
const event = (id: string, block: number): Event => ({ id, blockNumber: BigInt(block), name: id });

describe("launch index in Postgres", () => {
  it("resumes from the saved block after a restart and drops reorganised rows", async () => {
    const options = { startBlock: 0n, reorgDepth: 5n, persist: store.launchIndex<Event>("0xAbC") };
    await createIndexer(chain([event("a", 10), event("gone", 99)], 100n), options).sync();

    const reads: [bigint, bigint][] = [];
    const restarted = createIndexer(chain([event("a", 10), event("b", 101)], 102n, reads), options);
    await restarted.sync();

    expect(reads).toEqual([[95n, 102n]]);
    expect(restarted.list().map((e) => e.id)).toEqual(["b", "a"]);
    expect((await store.launchIndex<Event>("0xabc").load())!.events.map((e) => e.id)).toEqual(["b", "a"]);
  });

  it("catches up in limited steps", async () => {
    const index = createIndexer(chain([event("late", 55)], 60n), { startBlock: 0n, reorgDepth: 0n, chunk: 9n, maxChunks: 3, persist: store.launchIndex<Event>("0xstep") });
    await index.sync();
    expect(index.head()).toBe(29n);
    await index.sync();
    expect(index.head()).toBe(58n);
    await index.sync();
    expect(index.list().map((e) => e.id)).toEqual(["late"]);
  });

  it("retries an unsaved range on the next sync", async () => {
    const real = store.launchIndex<Event>("0xfail");
    let fail = true;
    const persist = { load: real.load, save: async (...args: Parameters<typeof real.save>) => { if (fail) throw new Error("down"); await real.save(...args); } };
    let head = 20n;
    const index = createIndexer({ head: async () => head, events: chain([event("early", 3), event("new", 30)], 0n).events }, { startBlock: 0n, reorgDepth: 1n, persist });
    await index.sync();
    fail = false;
    head = 40n;
    await index.sync();
    expect((await real.load())!.events.map((e) => e.id)).toEqual(["new", "early"]);
  });

  it("stores scan reports", async () => {
    await store.saveReport("1-0xAA", { score: 3 });
    expect(await store.findReport("1-0xaa")).toEqual({ score: 3 });
    expect(await store.findReport("missing")).toBeNull();
  });
});
