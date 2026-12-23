import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parseEther, type Abi, type Address, type Hex } from "viem";
import { communityFactory, fixedSupplyToken, logoRegistry, stakingPool, treasury, vestingVault } from "@ghostbyte/shared/artifacts";
import { startChain } from "./anvil";

let chain: Awaited<ReturnType<typeof startChain>>;
let token: Address;
beforeAll(async () => {
  chain = await startChain(8561);
  token = await chain.launch("Mod", "MOD", parseEther("1000000"));
}, 60_000);
afterAll(() => chain.stop());

async function deploy(artifact: { abi: Abi; bytecode: Hex }) {
  const hash = await chain.wallet.deployContract({ account: chain.account!, abi: artifact.abi, bytecode: artifact.bytecode });
  return (await chain.reader.waitForTransactionReceipt({ hash })).contractAddress!;
}
async function send(address: Address, abi: Abi, functionName: string, args: unknown[] = [], account = chain.account!) {
  const { request } = await chain.reader.simulateContract({ account, address, abi, functionName, args });
  await chain.reader.waitForTransactionReceipt({ hash: await chain.wallet.writeContract(request) });
}
const read = <T>(address: Address, abi: Abi, functionName: string, args: unknown[] = []) => chain.reader.readContract({ address, abi, functionName, args }) as Promise<T>;
const erc20 = fixedSupplyToken.abi as Abi;
const balance = (who: Address) => read<bigint>(token, erc20, "balanceOf", [who]);
const now = async () => (await chain.reader.getBlock()).timestamp;
async function warp(seconds: number) {
  await chain.test.increaseTime({ seconds });
  await chain.test.mine({ blocks: 1 });
}

describe("vesting vault", () => {
  it("releases nothing before the cliff, then linearly, then everything", async () => {
    const vault = await deploy(vestingVault);
    const abi = vestingVault.abi as Abi;
    await send(token, erc20, "approve", [vault, parseEther("1000")]);
    const start = await now();
    await send(vault, abi, "lock", [token, start, [{ beneficiary: chain.other!, amount: parseEther("1000"), cliff: 1000n, duration: 4000n }]]);
    await expect(send(vault, abi, "release", [0n])).rejects.toThrow("NothingToRelease");
    await warp(3000);
    await send(vault, abi, "release", [0n]);
    const half = await balance(chain.other!);
    expect(half >= parseEther("500") && half < parseEther("520")).toBe(true);
    await warp(10_000);
    await send(vault, abi, "release", [0n]);
    expect(await balance(chain.other!)).toBe(parseEther("1000"));
    await expect(send(vault, abi, "lock", [token, start, [{ beneficiary: chain.other!, amount: 1n, cliff: 0n, duration: 0n }]])).rejects.toThrow("InvalidPlan");
  });
});

describe("community", () => {
  it("stakes, pays rewards, and moves treasury funds only after a passed vote", async () => {
    const factory = await deploy(communityFactory);
    await send(factory, communityFactory.abi as Abi, "create", [token]);
    const c = await read<{ pool: Address; treasury: Address }>(factory, communityFactory.abi as Abi, "community", [0n]);
    const pool = stakingPool.abi as Abi;
    const gov = treasury.abi as Abi;
    await send(token, erc20, "approve", [c.pool, parseEther("200000")]);
    await send(c.pool, pool, "stake", [parseEther("100000")]);
    await send(c.pool, pool, "fund", [parseEther("1000"), 3600n]);
    await expect(send(c.pool, pool, "fund", [1n, 3600n * 100n])).rejects.toThrow("RateWouldDrop");
    await warp(7200);
    const before = await balance(chain.account!);
    await send(c.pool, pool, "claim");
    const reward = (await balance(chain.account!)) - before;
    expect(reward <= parseEther("1000") && reward > parseEther("999")).toBe(true);

    await send(token, erc20, "transfer", [c.treasury, parseEther("50")]);
    await expect(send(c.treasury, gov, "propose", [chain.other!, token, parseEther("5"), "x"], chain.other!)).rejects.toThrow("NotEnoughStake");
    await send(c.treasury, gov, "propose", [chain.other!, token, parseEther("5"), "Pay a contributor"]);
    await send(c.treasury, gov, "vote", [0n, true]);
    await expect(send(c.treasury, gov, "vote", [0n, true])).rejects.toThrow("CannotVote");
    await expect(send(c.treasury, gov, "execute", [0n])).rejects.toThrow("NotReady");
    await warp(6 * 86_400 + 10);
    const had = await balance(chain.other!);
    await send(c.treasury, gov, "execute", [0n]);
    expect((await balance(chain.other!)) - had).toBe(parseEther("5"));
    await expect(send(c.treasury, gov, "execute", [0n])).rejects.toThrow("NotReady");
    await send(c.pool, pool, "unstake", [parseEther("100000")]);
  });

  it("defeats a proposal without quorum", async () => {
    const factory = await deploy(communityFactory);
    await send(factory, communityFactory.abi as Abi, "create", [token]);
    const c = await read<{ pool: Address; treasury: Address }>(factory, communityFactory.abi as Abi, "community", [0n]);
    await send(token, erc20, "approve", [c.pool, parseEther("10")]);
    await send(c.pool, stakingPool.abi as Abi, "stake", [parseEther("10")]);
    await warp(10);
    await send(c.treasury, treasury.abi as Abi, "propose", [chain.other!, token, 1n, "small"]);
    await send(c.treasury, treasury.abi as Abi, "vote", [0n, true]);
    await warp(4 * 86_400);
    expect(await read<number>(c.treasury, treasury.abi as Abi, "state", [0n])).toBe(3);
  });
});

describe("community protections", () => {
  async function community() {
    const factory = await deploy(communityFactory);
    await send(factory, communityFactory.abi as Abi, "create", [token]);
    return read<{ pool: Address; treasury: Address }>(factory, communityFactory.abi as Abi, "community", [0n]);
  }
  const pool = stakingPool.abi as Abi;
  const gov = treasury.abi as Abi;

  it("does not let anyone squeeze the reward period", async () => {
    const c = await community();
    await send(token, erc20, "approve", [c.pool, parseEther("1000")]);
    await send(c.pool, pool, "fund", [parseEther("900"), 30n * 86_400n]);
    const finish = await read<bigint>(c.pool, pool, "periodFinish");
    await expect(send(c.pool, pool, "fund", [1n, 3600n], chain.other!)).rejects.toThrow("NotFunder");
    await expect(send(c.pool, pool, "fund", [1n, 3600n])).rejects.toThrow("PeriodWouldShorten");
    expect(await read<bigint>(c.pool, pool, "periodFinish")).toBe(finish);
  });

  it("does not let a single large staker empty the treasury at once", async () => {
    const c = await community();
    await send(token, erc20, "approve", [c.pool, parseEther("50000")]);
    await send(c.pool, pool, "stake", [parseEther("50000")]);
    await send(token, erc20, "transfer", [c.treasury, parseEther("1000")]);
    await warp(10);
    for (const amount of ["1000", "100", "90"]) {
      await send(c.treasury, gov, "propose", [chain.account!, token, parseEther(amount), "take"]);
    }
    for (const id of [0n, 1n, 2n]) await send(c.treasury, gov, "vote", [id, true]);
    await warp(6 * 86_400 + 10);
    await expect(send(c.treasury, gov, "execute", [0n])).rejects.toThrow("SpendTooLarge");
    await send(c.treasury, gov, "execute", [1n]);
    await expect(send(c.treasury, gov, "execute", [2n])).rejects.toThrow("CooldownActive");
    await warp(7 * 86_400 + 10);
    await send(c.treasury, gov, "execute", [2n]);
    expect(await balance(c.treasury)).toBe(parseEther("810"));
  });
});

describe("logo registry", () => {
  it("keeps one logo per author and limits the size", async () => {
    const registry = await deploy(logoRegistry);
    const abi = logoRegistry.abi as Abi;
    await send(registry, abi, "setLogo", [token, "0x52494646"]);
    expect(await read(registry, abi, "logoOf", [token, chain.account!])).toBe("0x52494646");
    expect(await read(registry, abi, "logoOf", [token, chain.other!])).toBe("0x");
    await expect(send(registry, abi, "setLogo", [token, `0x${"00".repeat(8193)}`])).rejects.toThrow("TooLarge");
  });
});
