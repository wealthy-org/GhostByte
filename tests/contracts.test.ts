import { spawn, type ChildProcess } from "node:child_process";
import { createPublicClient, createTestClient, createWalletClient, http, parseEventLogs, zeroAddress, type Address } from "viem";
import { foundry } from "viem/chains";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fixedSupplyToken, tokenFactory } from "@/lib/artifacts";
import { runRules } from "@/lib/rules";
import { collectFacts } from "@/lib/scan";

const transport = http("http://127.0.0.1:8599");
const reader = createPublicClient({ chain: foundry, transport, pollingInterval: 100 });
const wallet = createWalletClient({ chain: foundry, transport });
let node: ChildProcess;
let account: Address;
let other: Address;
let factory: Address;

beforeAll(async () => {
  node = spawn("node_modules/.bin/anvil", ["--port", "8599", "--silent"]);
  const test = createTestClient({ chain: foundry, mode: "anvil", transport });
  for (let i = 0; i < 100; i++) {
    try { await test.getAutomine(); break; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  [account, other] = await wallet.getAddresses();
  const hash = await wallet.deployContract({ account, abi: tokenFactory.abi, bytecode: tokenFactory.bytecode });
  factory = (await reader.waitForTransactionReceipt({ hash })).contractAddress!;
});
afterAll(() => { node.kill(); });

const launch = async (name: string, symbol: string, supply: bigint) => {
  const { request } = await reader.simulateContract({ account, address: factory, abi: tokenFactory.abi, functionName: "launch", args: [name, symbol, supply, ""] });
  const receipt = await reader.waitForTransactionReceipt({ hash: await wallet.writeContract(request) });
  return parseEventLogs({ abi: tokenFactory.abi, logs: receipt.logs, eventName: "TokenLaunched" })[0].args.token;
};

describe("contracts", () => {
  it("mints the fixed supply to the creator and supports transfer and allowance", async () => {
    const address = await launch("Night Owl", "OWL", 1000n);
    const token = { address, abi: fixedSupplyToken.abi } as const;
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
  it("rejects invalid input", async () => {
    await expect(launch("", "OWL", 1n)).rejects.toThrow();
    await expect(launch("A", "TOOLONGSYMBOL", 1n)).rejects.toThrow();
    await expect(launch("A", "A", 0n)).rejects.toThrow();
  });
  it("scans a factory token from the chain with no flags", async () => {
    const address = await launch("Clean", "CLN", 10n ** 18n);
    const facts = await collectFacts(reader as never, address, await reader.getBlockNumber());
    expect(runRules(facts!).score).toBe(0);
  });
});
