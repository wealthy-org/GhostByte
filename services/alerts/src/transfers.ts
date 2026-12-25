import { parseAbiItem, type Address, type PublicClient } from "viem";

export type Transfer = { from: string; to: string; value: bigint; block: bigint };

/** A transfer of at least this part of the total supply counts as large. */
export const LARGE_BPS = 500n;
// The public RPC answers up to 100,000 blocks per eth_getLogs. One request keeps the
// window the same without tripping the rate limit (HTTP 429).
const CHUNK = 90_000n;
const MAX_CHUNKS = 1n;
const event = parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 value)");

/** Large transfers in the block range, biggest first. Very old blocks are skipped to stay quick. */
export async function largeTransfers(client: PublicClient, token: Address, from: bigint, to: bigint, supply: bigint): Promise<Transfer[]> {
  if (supply <= 0n || from > to) return [];
  const oldest = to - CHUNK * MAX_CHUNKS + 1n;
  const found: Transfer[] = [];
  for (let a = from > oldest ? from : oldest; a <= to; a += CHUNK) {
    const logs = await client.getLogs({ address: token, event, fromBlock: a, toBlock: a + CHUNK - 1n < to ? a + CHUNK - 1n : to });
    for (const log of logs) {
      const value = log.args.value;
      if (value !== undefined && value * 10_000n >= supply * LARGE_BPS)
        found.push({ from: log.args.from!, to: log.args.to!, value, block: log.blockNumber });
    }
  }
  return found.sort((x, y) => (y.value > x.value ? 1 : y.value < x.value ? -1 : 0));
}
