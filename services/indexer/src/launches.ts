import { parseAbiItem } from "viem";
import { getStore } from "@ghostbyte/db";
import { FACTORY_ADDRESS, FACTORY_DEPLOY_BLOCK, publicClient } from "@ghostbyte/shared/chain";
import type { Launch } from "@ghostbyte/shared/types";
import { createIndexer, type IndexedEvent } from "./indexer";

const event = parseAbiItem("event TokenLaunched(address indexed creator, address indexed token, string name, string symbol, uint256 supply, string metadataURI)");
const CONFIRMATIONS = 20n;
type Row = IndexedEvent & Omit<Launch, "confirmed" | "time" | "blockNumber">;

const client = publicClient();
const index = createIndexer<Row>(
  {
    head: () => client.getBlockNumber(),
    events: async (fromBlock, toBlock) =>
      (await client.getLogs({ address: FACTORY_ADDRESS!, event, fromBlock, toBlock })).map((log) => ({
        id: `${log.transactionHash}:${log.logIndex}`, blockNumber: log.blockNumber, txHash: log.transactionHash,
        token: log.args.token!, creator: log.args.creator!, name: log.args.name!, symbol: log.args.symbol!, supply: log.args.supply!.toString(),
      })),
  },
  {
    startBlock: FACTORY_DEPLOY_BLOCK,
    // Keeps one request short when the index is far behind. Later requests continue from here.
    // The public RPC allows 100,000 blocks per read, and blocks come several times a second.
    chunk: 90_000n,
    maxChunks: 40,
    persist: FACTORY_ADDRESS ? getStore()?.launchIndex<Row>(FACTORY_ADDRESS) : undefined,
  },
);

const times = new Map<bigint, string>();
async function blockTime(blockNumber: bigint) {
  const hit = times.get(blockNumber);
  if (hit) return hit;
  const time = new Date(Number((await client.getBlock({ blockNumber })).timestamp) * 1000).toISOString();
  if (times.size > 2000) times.clear();
  times.set(blockNumber, time);
  return time;
}

/** Newest first. Confirmations are counted from the chain head, not from how far the index got. */
export async function readLaunches(offset = 0, limit = 50): Promise<{ launches: Launch[]; total: number }> {
  if (!FACTORY_ADDRESS) return { launches: [], total: 0 };
  await index.sync();
  const [head, all] = [await client.getBlockNumber(), index.list()];
  const launches = await Promise.all(all.slice(offset, offset + limit).map(async ({ id, blockNumber, ...row }) =>
    ({ ...row, blockNumber: blockNumber.toString(), time: await blockTime(blockNumber), confirmed: head - blockNumber >= CONFIRMATIONS })));
  return { launches, total: all.length };
}
