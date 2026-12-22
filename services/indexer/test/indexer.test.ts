import { describe, expect, it } from "vitest";
import { createIndexer } from "../src/indexer";

const setup = () => {
  const chain = { head: 100n, logs: [{ id: "a", blockNumber: 10n }, { id: "b", blockNumber: 95n }], fail: 0 };
  const index = createIndexer(
    { head: async () => chain.head, events: async (from, to) => { if (chain.fail-- > 0) throw new Error("timeout"); return chain.logs.filter((l) => l.blockNumber >= from && l.blockNumber <= to); } },
    { startBlock: 0n, reorgDepth: 20n, chunk: 30n, retryDelayMs: 1 },
  );
  return { chain, index, ids: () => index.list().map((e) => e.id) };
};

describe("indexer", () => {
  it("backfills in chunks without duplicates", async () => {
    const { index, ids } = setup();
    await index.sync(); await index.sync();
    expect(ids()).toEqual(["b", "a"]);
  });
  it("drops events removed by a reorg", async () => {
    const { chain, index, ids } = setup();
    await index.sync();
    chain.logs = [chain.logs[0], { id: "c", blockNumber: 96n }]; chain.head = 101n;
    await index.sync();
    expect(ids()).toEqual(["c", "a"]);
  });
  it("retries RPC timeouts", async () => {
    const { chain, index, ids } = setup();
    chain.fail = 2;
    await index.sync();
    expect(ids()).toHaveLength(2);
  });
  it("keeps the previous state when a sync fails", async () => {
    const { chain, index, ids } = setup();
    await index.sync();
    chain.fail = 10;
    await expect(index.sync()).rejects.toThrow();
    expect(ids()).toEqual(["b", "a"]);
  });
});
