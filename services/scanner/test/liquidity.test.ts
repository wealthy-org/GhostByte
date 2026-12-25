import { zeroAddress, type Address, type PublicClient } from "viem";
import { describe, expect, it } from "vitest";
import { VENUES, readLiquidity } from "../src/liquidity";
import { readVolume } from "../src/volume";
import { reviewSource } from "../src/source";
import { warningsFor } from "../src/warnings";

// Amazon • Robinhood Token on Robinhood Chain mainnet, and a pool address used as a stand-in.
const token = "0x12f190a9F9d7D37a250758b26824B97CE941bF54";
const pool = "0x52Da6b2ea089D0FB2054b057a88D8Aa516Cb54C3";
type Call = { functionName: string; address: Address; args: unknown[] };

const dex = (main: "ok" | "failed") => ({
  multicall: async ({ contracts }: { contracts: Call[] }) => contracts.map((c) => {
    if (c.functionName === "balanceOf") return c.address === token ? 500n * 10n ** 18n : 2n * 10n ** 18n;
    const isMain = c.address === VENUES[0]!.factory;
    if (isMain && main === "failed") return { status: "failure" };
    return { status: "success", result: isMain ? pool : zeroAddress };
  }),
}) as unknown as PublicClient;

describe("liquidity", () => {
  it("reads the mainnet exchanges, which are Uniswap V2 and Aerodrome Slipstream", () => {
    expect(VENUES.map((v) => v.name)).toEqual(["Uniswap V2", "Aerodrome Slipstream"]);
    expect(VENUES[0]!.weths[0]).toBe("0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73");
  });
  it("adds up the WETH in existing pools and names the venue", async () => {
    const [result] = await readLiquidity(dex("ok"), [{ address: token }]);
    expect(result).toMatchObject({ available: true, weth: 2, pools: [{ venue: "Uniswap V2", kind: "v2", fee: 0, token: "500" }] });
  });
  it("says unavailable instead of zero when the main exchange cannot be read", async () => {
    expect((await readLiquidity(dex("failed"), [{ address: token }]))[0]).toMatchObject({ available: false });
    expect((await readLiquidity(dex("ok"), [{ address: VENUES[0]!.weths[0]! }]))[0]).toMatchObject({ available: false });
  });
});

describe("volume", () => {
  it("adds the WETH side of v3 and v2 swaps over a day", async () => {
    let requests = 0;
    const client = {
      getBlock: async (args?: { blockNumber: bigint }) => ({ number: args?.blockNumber ?? 1_000_000n, timestamp: BigInt(args?.blockNumber ?? 1_000_000n) / 4n }),
      getLogs: async () => (requests++ ? [] : [
        { address: pool, args: { amount0: -3n * 10n ** 18n, amount1: 100n } },
        { address: pool, args: { amount0In: 10n ** 18n, amount0Out: 0n, amount1In: 0n, amount1Out: 5n } },
      ]),
    } as unknown as PublicClient;
    const { totals, hours } = await readVolume(client, [{ address: pool, quote: VENUES[0]!.weths[0]!, tokenAddress: token }]);
    expect(totals.get(pool.toLowerCase())).toBe(4);
    expect(requests).toBe(4);
    expect(hours).toBe(24);
  });
});

describe("source review", () => {
  it("lists restricted functions and ignores comments and strings", () => {
    const notes = reviewSource([{ path: "T.sol", code: `// tx.origin\ncontract T { string s = "selfdestruct("; function mint(uint a) external onlyOwner { x.delegatecall(""); } }` }]);
    expect(notes.map((n) => n.title)).toEqual(["1 action(s) only certain wallets can use", "Runs code from elsewhere"]);
    expect(notes[0]!.detail).toBe("mint (onlyOwner)");
  });
});

describe("warnings", () => {
  it("points out concentration, no pool and borrowed names without touching the score", () => {
    const base = { address: "0x1111111111111111111111111111111111111111" as const, name: "Night Owl", symbol: "OWL", topHolders: [{ address: "0xabc", share: 10 }], pooledWeth: 1 };
    expect(warningsFor(base)).toEqual([]);
    expect(warningsFor({ ...base, symbol: "USDC", pooledWeth: 0, topHolders: [{ address: "0xabc", share: 90 }] })).toHaveLength(3);
    // The real Amazon stock token is known by its mainnet address, so its own ticker is not a warning.
    expect(warningsFor({ ...base, address: token, name: "Amazon", symbol: "AMZN" })).toEqual([]);
    // The same ticker on any other address is a borrowed name.
    expect(warningsFor({ ...base, name: "Amazon", symbol: "AMZN" })).toHaveLength(1);
    expect(warningsFor({ ...base, pooledWeth: null })).toEqual([]);
  });
});
