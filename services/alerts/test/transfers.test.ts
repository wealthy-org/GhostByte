import type { PublicClient } from "viem";
import { describe, expect, it } from "vitest";
import { largeTransfers } from "../src/transfers";

const log = (value: bigint, blockNumber: bigint) => ({ args: { from: "0xa", to: "0xb", value }, blockNumber });

describe("large transfers", () => {
  it("keeps transfers of 5% or more, biggest first, and limits the range", async () => {
    const ranges: [bigint, bigint][] = [];
    const client = { getLogs: async ({ fromBlock, toBlock }: { fromBlock: bigint; toBlock: bigint }) => {
      ranges.push([fromBlock, toBlock]);
      return ranges.length === 1 ? [log(49n, 1n), log(50n, 2n), log(900n, 3n)] : [];
    } } as unknown as PublicClient;
    const found = await largeTransfers(client, "0x0", 1n, 200_000n, 1000n);
    expect(found.map((t) => t.value)).toEqual([900n, 50n]);
    expect(ranges).toHaveLength(10);
    expect(ranges[0]![0]).toBe(110_001n);
    expect(ranges.at(-1)![1]).toBe(200_000n);
  });
});
