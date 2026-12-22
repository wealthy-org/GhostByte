import { parseEther } from "viem";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { disassemble } from "@ghostbyte/scanner/rules";
import { fixedSupplyToken, tokenFactory } from "@ghostbyte/shared/artifacts";
import { startChain } from "./anvil";

let chain: Awaited<ReturnType<typeof startChain>>;
beforeAll(async () => { chain = await startChain(8593); });
afterAll(() => { chain.stop(); });

const functions = (abi: readonly { type: string; name?: string }[]) => abi.filter((i) => i.type === "function").map((i) => i.name).sort();

describe("security properties", () => {
  it("exposes only the standard ERC-20 surface", () => expect(functions(fixedSupplyToken.abi)).toEqual(["allowance", "approve", "balanceOf", "decimals", "name", "symbol", "totalSupply", "transfer", "transferFrom"]));
  it("gives the factory no admin functions", () => expect(functions(tokenFactory.abi)).toEqual(["MAX_SUPPLY", "launch"]));
  it("contains no self-destruct or delegatecall", () => {
    const { opcodes } = disassemble(fixedSupplyToken.deployedBytecode);
    expect([opcodes.has(0xff), opcodes.has(0xf4)]).toEqual([false, false]);
  });
  it("cannot receive ETH", async () => {
    await expect(chain.reader.call({ account: chain.account, to: chain.factory, value: parseEther("1") })).rejects.toThrow();
  });
});
