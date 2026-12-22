import { formatUnits, parseAbiItem, type Address, type PublicClient } from "viem";
import type { Pool } from "./liquidity";

const V3_SWAP = parseAbiItem("event Swap(address indexed sender, address indexed recipient, int256 amount0, int256 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick)");
const V2_SWAP = parseAbiItem("event Swap(address indexed sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out, address indexed to)");

/** The public RPC answers at most this many blocks per log request. */
const SPAN = 100_000n;
const MAX_REQUESTS = 10n;

export type TradedPool = Pick<Pool, "address" | "quote"> & { tokenAddress: Address };

/**
 * WETH traded through each pool in about the last 24 hours, from Swap events.
 * Returns the hours actually covered, which is lower only if blocks become much faster.
 */
export async function readVolume(client: PublicClient, pools: TradedPool[]) {
  const totals = new Map<string, number>(pools.map((p) => [p.address.toLowerCase(), 0]));
  if (!pools.length) return { totals, hours: 24 };
  const head = await client.getBlock();
  const back = head.number > SPAN ? SPAN : head.number;
  const earlier = await client.getBlock({ blockNumber: head.number - back });
  const perBlock = Number(head.timestamp - earlier.timestamp) / Number(back || 1n) || 1;
  let blocks = BigInt(Math.ceil(86_400 / perBlock));
  if (blocks > SPAN * MAX_REQUESTS) blocks = SPAN * MAX_REQUESTS;
  const first = head.number > blocks ? head.number - blocks + 1n : 0n;

  const bySide = new Map(pools.map((p) => [p.address.toLowerCase(), BigInt(p.quote) < BigInt(p.tokenAddress)]));
  for (let from = first; from <= head.number; from += SPAN) {
    const to = from + SPAN - 1n < head.number ? from + SPAN - 1n : head.number;
    const logs = await client.getLogs({ address: pools.map((p) => p.address), events: [V3_SWAP, V2_SWAP], fromBlock: from, toBlock: to });
    for (const log of logs) {
      const key = log.address.toLowerCase();
      const wethIsFirst = bySide.get(key);
      if (wethIsFirst === undefined) continue;
      const a = log.args as Record<string, bigint | undefined>;
      const raw = a.amount0 !== undefined
        ? (wethIsFirst ? a.amount0 : a.amount1!)
        : wethIsFirst ? a.amount0In! + a.amount0Out! : a.amount1In! + a.amount1Out!;
      totals.set(key, totals.get(key)! + Number(formatUnits(raw < 0n ? -raw : raw, 18)));
    }
  }
  return { totals, hours: Math.min(24, Math.round((Number(blocks) * perBlock) / 3600)) };
}
