import * as fc from "fast-check";
import { BaseError, ContractFunctionRevertedError, type Address } from "viem";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fixedSupplyToken, tokenFactory } from "@ghostbyte/shared/artifacts";
import { startChain } from "./anvil";

let chain: Awaited<ReturnType<typeof startChain>>;
beforeAll(async () => { chain = await startChain(8593); });
afterAll(() => { chain.stop(); });

const MAX_SUPPLY = 10n ** 33n;
const bytes = (value: string) => new TextEncoder().encode(value).length;
// Mixes ordinary lengths with values around each limit; multi-byte characters count as several bytes.
const text = (limit: number) =>
  fc.oneof(fc.string({ unit: "grapheme", maxLength: limit + 2 }), fc.integer({ min: 0, max: limit + 2 }).map((n) => "a".repeat(n)));
const supply = fc.oneof(
  fc.bigInt({ min: 0n, max: MAX_SUPPLY * 2n }),
  fc.constantFrom(0n, 1n, MAX_SUPPLY, MAX_SUPPLY + 1n, 2n ** 256n - 1n),
);

/** Returns the custom error name, or null when the launch would succeed. */
async function simulate(args: readonly [string, string, bigint, string]) {
  try {
    await chain.reader.simulateContract({ account: chain.account, address: chain.factory, abi: tokenFactory.abi, functionName: "launch", args });
    return null;
  } catch (error) {
    const revert = error instanceof BaseError ? error.walk((e) => e instanceof ContractFunctionRevertedError) : null;
    if (revert instanceof ContractFunctionRevertedError && revert.data) return revert.data.errorName;
    throw error;
  }
}

describe("fuzz: TokenFactory limits", () => {
  it("accepts exactly the inputs inside the limits", async () => {
    await fc.assert(
      fc.asyncProperty(text(50), text(11), supply, text(200), async (name, symbol, amount, uri) => {
        const expected =
          bytes(name) === 0 || bytes(name) > 50 ? "InvalidName"
          : bytes(symbol) === 0 || bytes(symbol) > 11 ? "InvalidSymbol"
          : amount === 0n || amount > MAX_SUPPLY ? "InvalidSupply"
          : bytes(uri) > 200 ? "MetadataTooLong"
          : null;
        expect(await simulate([name, symbol, amount, uri])).toBe(expected);
      }),
      { numRuns: 200 },
    );
  });
});

describe("invariant: FixedSupplyToken supply", () => {
  it("stays constant and equals the sum of balances after any transfers", async () => {
    const holders: Address[] = (await chain.wallet.getAddresses()).slice(0, 3);
    const transfer = fc.record({ from: fc.nat(2), to: fc.nat(2), amount: fc.bigInt({ min: 0n, max: 1500n }) });
    await fc.assert(
      fc.asyncProperty(fc.array(transfer, { minLength: 1, maxLength: 8 }), async (transfers) => {
        const token = { address: await chain.launch("Fuzz", "FZZ", 1000n), abi: fixedSupplyToken.abi } as const;
        const model = [1000n, 0n, 0n];
        for (const { from, to, amount } of transfers) {
          const call = { ...token, account: holders[from]!, functionName: "transfer", args: [holders[to]!, amount] } as const;
          if (amount > model[from]!) {
            await expect(chain.reader.simulateContract(call)).rejects.toThrow();
            continue;
          }
          await chain.reader.waitForTransactionReceipt({ hash: await chain.wallet.writeContract(call) });
          model[from]! -= amount;
          model[to]! += amount;
        }
        const balances = await Promise.all(holders.map((who) => chain.reader.readContract({ ...token, functionName: "balanceOf", args: [who] })));
        expect(balances).toEqual(model);
        expect(await chain.reader.readContract({ ...token, functionName: "totalSupply" })).toBe(1000n);
      }),
      { numRuns: 25 },
    );
  }, 120_000);
});
