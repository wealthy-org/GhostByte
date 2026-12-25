import { formatUnits, getAddress, parseAbi, zeroAddress, type Address, type PublicClient } from "viem";
import { WETH } from "@ghostbyte/shared/tokens";

type Venue = { name: string; kind: "v2" | "v3" | "slipstream"; factory: Address; weths: Address[] };

/**
 * Exchanges on Robinhood Chain mainnet. Both were checked against the chain before being listed:
 * the Uniswap V2 factory answers getPair() for real WETH pairs and counts 172,757 pairs, and the
 * Aerodrome Slipstream factory answers getPool() at tick spacings 1, 50 and 100. The old testnet
 * venues are gone; nothing here is an unofficial copy that anyone could have deployed.
 *
 * Only WETH-quoted pools are counted. Stock tokens here trade mostly against USDG, so the number
 * below is a floor, never the full picture, which is what the report says next to it.
 */
export const VENUES: Venue[] = [
  { name: "Uniswap V2", kind: "v2", factory: "0x8bceaa40b9acdfaedf85adf4ff01f5ad6517937f", weths: [WETH] },
  { name: "Aerodrome Slipstream", kind: "slipstream", factory: "0xc63d7338c178e805c544b8f897066bd3bbcbe136", weths: [WETH] },
];
const FEES = [100, 500, 3000, 10_000];
/** Slipstream keys its pools by tick spacing instead of a fee tier. */
const TICK_SPACINGS = [1, 50, 100, 200, 2000];

// Separate ABIs on purpose: uint24 and int24 produce two overloads of the same name, and viem
// cannot tell them apart from a plain number argument.
const balanceAbi = parseAbi(["function balanceOf(address) view returns (uint256)"]);
const abis = {
  v2: parseAbi(["function getPair(address,address) view returns (address)"]),
  v3: parseAbi(["function getPool(address,address,uint24) view returns (address)"]),
  slipstream: parseAbi(["function getPool(address,address,int24) view returns (address)"]),
} as const;
const lookupFn = { v2: "getPair", v3: "getPool", slipstream: "getPool" } as const;

/** `fee` is the fee tier for "v3" and the tick spacing for "slipstream". It is 0 for "v2". */
export type Pool = { address: Address; venue: string; kind: "v2" | "v3" | "slipstream"; fee: number; quote: Address; weth: string; token: string };
export type Liquidity =
  | { available: true; source: string; weth: number; pools: Pool[] }
  | { available: false; reason: string };

const SOURCE = "WETH pools on Uniswap V2 and Aerodrome Slipstream. Pools quoted in USDG are not counted";

/** WETH-paired pool balances for several tokens. Balances are not the same as tradable depth. */
export async function readLiquidity(
  client: PublicClient, tokens: { address: Address; decimals?: number | null }[], blockNumber?: bigint,
): Promise<Liquidity[]> {
  try {
    const lookups = tokens.flatMap(({ address }) => {
      const token = getAddress(address);
      return VENUES.flatMap((venue) => venue.weths.flatMap((quote) => {
        if (venue.kind === "v2") return [{ token, venue, quote, fee: 0 }];
        if (venue.kind === "slipstream") return TICK_SPACINGS.map((fee) => ({ token, venue, quote, fee }));
        return FEES.map((fee) => ({ token, venue, quote, fee }));
      }));
    });
    // The lookups mix three different ABIs, which TypeScript cannot narrow inside one array, so the
    // shape of the answer is stated here instead.
    type Found = { status: "success"; result: Address } | { status: "failure"; error: unknown };
    const found = (await client.multicall({
      blockNumber, allowFailure: true,
      contracts: lookups.map((l) => ({
        address: l.venue.factory, abi: abis[l.venue.kind], functionName: lookupFn[l.venue.kind],
        args: l.venue.kind === "v2" ? [l.token, l.quote] : [l.token, l.quote, l.fee],
      })) as never,
    })) as Found[];
    // Without the main exchange an answer of "no pools" would be wrong.
    if (lookups.some((l, i) => l.venue === VENUES[0] && found[i]!.status !== "success")) throw new Error("main DEX unreadable");
    const pools = lookups.flatMap((l, i) => {
      const result = found[i]!.status === "success" ? (found[i]!.result as Address) : zeroAddress;
      return result === zeroAddress ? [] : [{ ...l, pool: result }];
    });
    const balances = pools.length
      ? ((await client.multicall({
          blockNumber, allowFailure: false,
          contracts: pools.flatMap((p) => [p.quote, p.token].map((asset) => ({ address: asset, abi: balanceAbi, functionName: "balanceOf", args: [p.pool] }) as const)),
        })) as bigint[])
      : [];

    return tokens.map((t) => {
      const address = getAddress(t.address);
      if (address === getAddress(WETH)) return { available: false, reason: "This token is WETH, which others are priced in." };
      const own = pools.flatMap((p, i) => p.token !== address ? [] : [({
        address: p.pool, venue: p.venue.name, kind: p.venue.kind, fee: p.fee, quote: p.quote,
        weth: formatUnits(balances[i * 2]!, 18), token: formatUnits(balances[i * 2 + 1]!, t.decimals ?? 18),
      } as Pool)]);
      return { available: true, source: SOURCE, weth: own.reduce((sum, p) => sum + Number(p.weth), 0), pools: own };
    });
  } catch {
    return tokens.map(() => ({ available: false, reason: "The exchanges could not be checked." }));
  }
}
