import { formatUnits, getAddress, parseAbi, zeroAddress, type Address, type PublicClient } from "viem";

/** Synthra, a third-party Uniswap V3 style DEX on the testnet. Its factory source is not verified on the explorer. */
export const DEX = {
  name: "Synthra V3",
  factory: "0x911b4000D3422F482F4062a913885f7b035382Df" as Address,
  weth: "0x33e4191705c386532ba27cBF171Db86919200B94" as Address,
  fees: [100, 500, 3000, 10_000],
};

const abi = parseAbi([
  "function getPool(address,address,uint24) view returns (address)",
  "function balanceOf(address) view returns (uint256)",
]);

export type Pool = { address: Address; fee: number; weth: string; token: string };
export type Liquidity =
  | { available: true; source: string; weth: number; pools: Pool[] }
  | { available: false; reason: string };

const SOURCE = `${DEX.name} WETH pools (third-party DEX)`;

/** WETH-paired pool balances for several tokens. Balances are not the same as tradable depth. */
export async function readLiquidity(
  client: PublicClient, tokens: { address: Address; decimals?: number | null }[], blockNumber?: bigint,
): Promise<Liquidity[]> {
  try {
    const pairs = tokens.flatMap(({ address }) => DEX.fees.map((fee) => ({ address: getAddress(address), fee })));
    const found = (await client.multicall({
      blockNumber, allowFailure: false,
      contracts: pairs.map((p) => ({ address: DEX.factory, abi, functionName: "getPool", args: [p.address, DEX.weth, p.fee] }) as const),
    })) as Address[];
    const pools = pairs.map((p, i) => ({ ...p, pool: found[i]! })).filter((p) => p.pool !== zeroAddress);
    const balances = pools.length
      ? ((await client.multicall({
          blockNumber, allowFailure: false,
          contracts: pools.flatMap((p) => [DEX.weth, p.address].map((asset) => ({ address: asset, abi, functionName: "balanceOf", args: [p.pool] }) as const)),
        })) as bigint[])
      : [];

    return tokens.map((t) => {
      const address = getAddress(t.address);
      if (address === DEX.weth) return { available: false, reason: "This token is WETH, the quote asset." };
      const own = pools.flatMap((p, i) => p.address !== address ? [] : [{
        address: p.pool, fee: p.fee,
        weth: formatUnits(balances[i * 2]!, 18), token: formatUnits(balances[i * 2 + 1]!, t.decimals ?? 18),
      }]);
      return { available: true, source: SOURCE, weth: own.reduce((sum, p) => sum + Number(p.weth), 0), pools: own };
    });
  } catch {
    return tokens.map(() => ({ available: false, reason: "The DEX could not be read at this block." }));
  }
}
