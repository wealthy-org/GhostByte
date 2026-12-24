import { formatUnits, getAddress, parseAbi, zeroAddress, type Address, type PublicClient } from "viem";

const SYNTHRA_WETH: Address = "0x33e4191705c386532ba27cBF171Db86919200B94";
const CANONICAL_WETH: Address = "0x7943e237c7F95DA44E0301572D358911207852Fa";

type Venue = { name: string; kind: "v2" | "v3"; factory: Address; weths: Address[] };

/**
 * Third-party testnet DEXs. The first one holds nearly all the liquidity. The others are community
 * copies of Uniswap that anyone could have deployed, so they are labelled unofficial.
 */
export const VENUES: Venue[] = [
  { name: "Synthra V3", kind: "v3", factory: "0x911b4000D3422F482F4062a913885f7b035382Df", weths: [SYNTHRA_WETH] },
  { name: "Unofficial Uniswap V3 copy", kind: "v3", factory: "0xdf9e3D6ffaC4513dD7b053212bbECcbCD15ec932", weths: [CANONICAL_WETH, SYNTHRA_WETH] },
  { name: "Unofficial Uniswap V2 copy", kind: "v2", factory: "0x6C4cA684D84761E193cB23d62b22fA83bB35E54E", weths: [CANONICAL_WETH, SYNTHRA_WETH] },
];
const FEES = [100, 500, 3000, 10_000];

const abi = parseAbi([
  "function getPool(address,address,uint24) view returns (address)",
  "function getPair(address,address) view returns (address)",
  "function balanceOf(address) view returns (uint256)",
]);

export type Pool = { address: Address; venue: string; kind: "v2" | "v3"; fee: number; quote: Address; weth: string; token: string };
export type Liquidity =
  | { available: true; source: string; weth: number; pools: Pool[] }
  | { available: false; reason: string };

const SOURCE = "WETH pools on third-party testnet DEXs";

/** WETH-paired pool balances for several tokens. Balances are not the same as tradable depth. */
export async function readLiquidity(
  client: PublicClient, tokens: { address: Address; decimals?: number | null }[], blockNumber?: bigint,
): Promise<Liquidity[]> {
  try {
    const lookups = tokens.flatMap(({ address }) => {
      const token = getAddress(address);
      return VENUES.flatMap((venue) => venue.weths.flatMap((quote) => (venue.kind === "v3" ? FEES : [3000])
        .map((fee) => ({ token, venue, quote, fee }))));
    });
    const found = await client.multicall({
      blockNumber, allowFailure: true,
      contracts: lookups.map((l) => (l.venue.kind === "v3"
        ? { address: l.venue.factory, abi, functionName: "getPool", args: [l.token, l.quote, l.fee] } as const
        : { address: l.venue.factory, abi, functionName: "getPair", args: [l.token, l.quote] } as const)),
    });
    // Without the main DEX an answer of "no pools" would be wrong.
    if (lookups.some((l, i) => l.venue === VENUES[0] && found[i]!.status !== "success")) throw new Error("main DEX unreadable");
    const pools = lookups.flatMap((l, i) => {
      const result = found[i]!.status === "success" ? (found[i]!.result as Address) : zeroAddress;
      return result === zeroAddress ? [] : [{ ...l, pool: result }];
    });
    const balances = pools.length
      ? ((await client.multicall({
          blockNumber, allowFailure: false,
          contracts: pools.flatMap((p) => [p.quote, p.token].map((asset) => ({ address: asset, abi, functionName: "balanceOf", args: [p.pool] }) as const)),
        })) as bigint[])
      : [];

    return tokens.map((t) => {
      const address = getAddress(t.address);
      if (address === SYNTHRA_WETH || address === CANONICAL_WETH) return { available: false, reason: "This token is WETH, which others are priced in." };
      const own = pools.flatMap((p, i) => p.token !== address ? [] : [{
        address: p.pool, venue: p.venue.name, kind: p.venue.kind, fee: p.fee, quote: p.quote,
        weth: formatUnits(balances[i * 2]!, 18), token: formatUnits(balances[i * 2 + 1]!, t.decimals ?? 18),
      }]);
      return { available: true, source: SOURCE, weth: own.reduce((sum, p) => sum + Number(p.weth), 0), pools: own };
    });
  } catch {
    return tokens.map(() => ({ available: false, reason: "The exchanges could not be checked." }));
  }
}
