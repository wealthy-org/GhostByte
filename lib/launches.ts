import { parseAbiItem } from "viem";
import { FACTORY_ADDRESS, publicClient } from "./chain";

export type Launch = { token: string; creator: string; name: string; symbol: string; supply: string; txHash: string; blockNumber: string; time: string; confirmed: boolean };

const event = parseAbiItem("event TokenLaunched(address indexed creator, address indexed token, string name, string symbol, uint256 supply, string metadataURI)");
const CHUNK = 9_000n;
const CONFIRMATIONS = 20n;

/** Reads factory events directly from the chain on every call, so reorganised blocks drop out on refresh. */
export async function readLaunches(maxChunks = 20): Promise<Launch[]> {
  if (!FACTORY_ADDRESS) return [];
  const client = publicClient();
  const head = await client.getBlockNumber();
  const start = BigInt(process.env.FACTORY_DEPLOY_BLOCK ?? 0);
  const logs = [];
  let to = head;
  for (let i = 0; i < maxChunks && to >= start && logs.length < 50; i++) {
    const from = to - CHUNK > start ? to - CHUNK : start;
    logs.push(...(await client.getLogs({ address: FACTORY_ADDRESS, event, fromBlock: from, toBlock: to })));
    if (from === start) break;
    to = from - 1n;
  }
  const recent = logs.sort((a, b) => Number(b.blockNumber - a.blockNumber)).slice(0, 50);
  return Promise.all(recent.map(async (log) => {
    const block = await client.getBlock({ blockNumber: log.blockNumber });
    return {
      token: log.args.token!, creator: log.args.creator!, name: log.args.name!, symbol: log.args.symbol!,
      supply: log.args.supply!.toString(), txHash: log.transactionHash, blockNumber: log.blockNumber.toString(),
      time: new Date(Number(block.timestamp) * 1000).toISOString(), confirmed: head - log.blockNumber >= CONFIRMATIONS,
    };
  }));
}
