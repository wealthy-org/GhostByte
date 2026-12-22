import { zeroAddress, type Address } from "viem";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fixedSupplyToken } from "@ghostbyte/shared/artifacts";
import { startChain } from "./anvil";

let chain: Awaited<ReturnType<typeof startChain>>;
beforeAll(async () => { chain = await startChain(8591); });
afterAll(() => { chain.stop(); });

describe("FixedSupplyToken", () => {
  it("mints the fixed supply to the creator and supports transfer and allowance", async () => {
    const { reader, wallet, account, other } = chain;
    const token = { address: await chain.launch("Night Owl", "OWL", 1000n), abi: fixedSupplyToken.abi } as const;
    const balance = (who: Address) => reader.readContract({ ...token, functionName: "balanceOf", args: [who] });
    const send = async (from: Address, functionName: "transfer" | "approve" | "transferFrom", args: readonly unknown[]) =>
      reader.waitForTransactionReceipt({ hash: await wallet.writeContract({ ...token, account: from, functionName, args } as never) });
    expect(await balance(account)).toBe(1000n);
    await send(account, "transfer", [other, 10n]);
    await send(account, "approve", [other, 5n]);
    await send(other, "transferFrom", [account, other, 5n]);
    expect(await balance(other)).toBe(15n);
    expect(await reader.readContract({ ...token, functionName: "totalSupply" })).toBe(1000n);
    await expect(reader.simulateContract({ ...token, account, functionName: "transfer", args: [zeroAddress, 1n] })).rejects.toThrow();
  });
});
