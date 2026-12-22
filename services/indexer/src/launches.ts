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
    maxChunks: 40,
    persist: FACTORY_ADDRESS ? getStore()?.launchIndex<Row>(FACTORY_ADDRESS) : undefined,
  },
);

export async function readLaunches(): Promise<Launch[]> {
  if (!FACTORY_ADDRESS) return [];
  await index.sync();
  const head = index.head()!;
  return Promise.all(index.list().slice(0, 50).map(async ({ id, blockNumber, ...row }) => {
    const block = await client.getBlock({ blockNumber });
    return { ...row, blockNumber: blockNumber.toString(), time: new Date(Number(block.timestamp) * 1000).toISOString(), confirmed: head - blockNumber >= CONFIRMATIONS };
  }));
}
