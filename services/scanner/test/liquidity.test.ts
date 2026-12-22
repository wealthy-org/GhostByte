import { zeroAddress, type PublicClient } from "viem";
import { describe, expect, it } from "vitest";
import { DEX, readLiquidity } from "../src/liquidity";

const token = "0x5884aD2f920c162CFBbACc88C9C51AA75eC09E02";
const pool = "0x52Da6b2ea089D0FB2054b057a88D8Aa516Cb54C3";

describe("liquidity", () => {
  it("adds up the WETH in existing pools", async () => {
    let call = 0;
    const client = { multicall: async () => (++call === 1 ? [zeroAddress, zeroAddress, pool, zeroAddress] : [2n * 10n ** 18n, 500n * 10n ** 18n]) } as unknown as PublicClient;
    const [result] = await readLiquidity(client, [{ address: token }]);
    expect(result).toMatchObject({ available: true, weth: 2, pools: [{ fee: 3000, token: "500" }] });
  });
  it("says unavailable instead of zero when the DEX cannot be read", async () => {
    const client = { multicall: async () => { throw new Error("rpc"); } } as unknown as PublicClient;
    expect((await readLiquidity(client, [{ address: token }]))[0]).toMatchObject({ available: false });
    expect((await readLiquidity({ multicall: async () => Array(4).fill(zeroAddress) } as unknown as PublicClient, [{ address: DEX.weth }]))[0]).toMatchObject({ available: false });
  });
});
