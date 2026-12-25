import { erc20Abi, getAddress, hexToString, isAddress, pad, parseAbiItem, size, slice, toEventSelector, type Abi, type Address, type PublicClient } from "viem";
import { readLaunches } from "@ghostbyte/indexer";
import { readLogs } from "@ghostbyte/indexer/explorer";
import { runRules } from "@ghostbyte/scanner/rules";
import { scanToken } from "@ghostbyte/scanner/scan";
import { logoRegistry, fixedSupplyToken, stakingPool, vestingVault } from "@ghostbyte/shared/artifacts";
import { explorerApiUrl, FACTORY_ADDRESS, LOGOS_ADDRESS, VAULT_ADDRESS, publicClient } from "@ghostbyte/shared/chain";

/** Read-only data for public pages and share cards. Everything comes from the chain or the explorer. */
const client = () => publicClient() as PublicClient;

const cache = new Map<string, { expires: number; value: Promise<unknown> }>();
/** Keeps repeated page views and link previews from hammering the public RPC. */
export function cached<T>(key: string, ms: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as Promise<T>;
  if (cache.size > 300) cache.clear();
  const value = load();
  cache.set(key, { expires: Date.now() + ms, value });
  value.catch(() => cache.delete(key));
  return value;
}

export async function logoOf(token: Address, author: Address): Promise<string | undefined> {
  if (!LOGOS_ADDRESS) return;
  const bytes = await client().readContract({ address: LOGOS_ADDRESS, abi: logoRegistry.abi, functionName: "logoOf", args: [token, author] }).catch(() => "0x" as const);
  if (size(bytes) < 12) return;
  const type = slice(bytes, 0, 4) === "0x89504e47" ? "png" : hexToString(slice(bytes, 8, 12)) === "WEBP" ? "webp" : null;
  return type ? `data:image/${type};base64,${Buffer.from(bytes.slice(2), "hex").toString("base64")}` : undefined;
}

export type LockInfo = {
  id: string; token: Address; name: string; symbol: string; decimals: number; beneficiary: Address; funder: Address; vault: Address;
  total: bigint; released: bigint; claimable: bigint; supply: bigint; start: number; unlockStart: number; end: number; logo?: string;
};

export function lockData(id: string): Promise<LockInfo | null> {
  if (!VAULT_ADDRESS || !/^\d{1,9}$/.test(id)) return Promise.resolve(null);
  return cached(`lock:${id}`, 15_000, async () => {
    const vault = VAULT_ADDRESS!;
    const read = <T,>(functionName: string, args: unknown[]) => client().readContract({ address: vault, abi: vestingVault.abi as Abi, functionName, args }) as Promise<T>;
    const s = await read<{ token: Address; funder: Address; beneficiary: Address; total: bigint; released: bigint; start: bigint; cliff: bigint; duration: bigint }>("schedule", [BigInt(id)])
      .catch(async (error) => {
        // An id past the end reverts. Anything else is a network problem and must not read as "not found".
        if (/revert|out of bounds|panic/i.test((error as Error).message)) return null;
        throw error;
      });
    if (!s) return null;
    const token = { address: s.token, abi: erc20Abi } as const;
    const [vested, name, symbol, decimals, supply] = await Promise.all([
      read<bigint>("vested", [BigInt(id)]),
      client().readContract({ ...token, functionName: "name" }).catch(() => "Unnamed"),
      client().readContract({ ...token, functionName: "symbol" }).catch(() => "TOKEN"),
      client().readContract({ ...token, functionName: "decimals" }),
      client().readContract({ ...token, functionName: "totalSupply" }),
    ]);
    return {
      id, token: s.token, name: name.slice(0, 40), symbol: symbol.slice(0, 20), decimals, beneficiary: s.beneficiary, funder: s.funder, vault,
      total: s.total, released: s.released, claimable: vested - s.released, supply,
      start: Number(s.start) * 1000, unlockStart: Number(s.start + s.cliff) * 1000, end: Number(s.start + s.cliff + s.duration) * 1000,
    };
  });
}

const LOCKED = toEventSelector("Locked(uint256,address,address,address,uint256)");

/** Schedule ids per token, from the vault's events. */
const lockIds = () => cached("lock-ids", 60_000, async () => {
  const ids = new Map<string, string[]>();
  if (!VAULT_ADDRESS) return ids;
  for (const log of (await readLogs(VAULT_ADDRESS)).items) {
    if (log.topics[0] !== LOCKED) continue;
    const token = `0x${log.topics[2]!.slice(26)}`.toLowerCase();
    ids.set(token, [...(ids.get(token) ?? []), BigInt(log.topics[1]!).toString()]);
  }
  return ids;
});

export async function locksFor(token: Address) {
  const ids = (await lockIds()).get(token.toLowerCase()) ?? [];
  return (await Promise.all(ids.slice(0, 20).map(lockData))).filter((l): l is LockInfo => !!l);
}

/** Share of supply still held by the vault for a token, in percent. */
export const lockedShare = (locks: LockInfo[]) =>
  locks.length && locks[0]!.supply > 0n ? Number((locks.reduce((sum, l) => sum + l.total - l.released, 0n) * 10_000n) / locks[0]!.supply) / 100 : 0;

export const tokenLaunch = async (token: string) =>
  (await cached("launches-all", 30_000, () => readLaunches(0, 500))).launches.find((l) => l.token.toLowerCase() === token.toLowerCase());

const LAUNCHED = parseAbiItem("event TokenLaunched(address indexed creator, address indexed token, string name, string symbol, uint256 supply, string metadataURI)");

/** The link the creator gave at launch. Only https and ipfs links are passed on. */
async function infoLink(token: Address, block: bigint) {
  if (!FACTORY_ADDRESS) return;
  const [log] = await client().getLogs({ address: FACTORY_ADDRESS, event: LAUNCHED, args: { token }, fromBlock: block, toBlock: block });
  const uri = log?.args.metadataURI;
  return uri && /^(https|ipfs):\/\/\S+$/.test(uri) ? uri : undefined;
}

export function tokenData(address: string) {
  if (!isAddress(address, { strict: false })) return Promise.resolve(null);
  const token = getAddress(address);
  return cached(`token:${token}`, 60_000, async () => {
    const report = await scanToken(token).catch((error) => { if ((error as Error).name === "Error" && /No contract code/.test((error as Error).message)) return null; throw error; });
    if (!report || report.token.decimals === null || !report.token.totalSupply) return null;
    const [launch, locks] = await Promise.all([tokenLaunch(token).catch(() => undefined), locksFor(token).catch(() => null)]);
    const logo = launch ? await logoOf(token, launch.creator as Address) : undefined;
    const info = launch ? await infoLink(token, BigInt(launch.blockNumber)).catch(() => undefined) : undefined;
    return { address: token, report, launch, locks, logo, info };
  });
}

/** The largest holders' share of supply, from the explorer. Null when it could not be read. */
export const topHolders = (token: string, supply: bigint) => cached(`top:${token}`, 120_000, async () => {
  const res = await fetch(explorerApiUrl(`/tokens/${token}/holders`), { signal: AbortSignal.timeout(8000), redirect: "error", cache: "no-store" });
  if (!res.ok || supply <= 0n) return null;
  const { items } = (await res.json()) as { items: { address: { hash: string }; value: string }[] };
  return items.slice(0, 5).map((h) => ({ address: h.address.hash, share: Number((BigInt(h.value) * 10_000n) / supply) / 100 }));
}).catch(() => null);

const STAKED = toEventSelector("Staked(address,uint256)");

/** The biggest current stake in a pool. Voting power is stake, so this shows who can decide. */
export function topStaker(pool: Address) {
  return cached(`staker:${pool}`, 20_000, async () => {
    const { items, complete } = await readLogs(pool);
    const accounts = [...new Set(items.filter((l) => l.topics[0] === STAKED).map((l) => getAddress(slice(pad(l.topics[1] as `0x${string}`), 12))))].slice(0, 300);
    const read = (functionName: string, args: unknown[] = []) => client().readContract({ address: pool, abi: stakingPool.abi as Abi, functionName, args }) as Promise<bigint>;
    const stakes = await Promise.all(accounts.map(async (account) => ({ account, stake: await read("staked", [account]) })));
    const top = stakes.reduce<{ account: Address | null; stake: bigint }>((best, s) => (s.stake > best.stake ? s : best), { account: null, stake: 0n });
    return { account: top.account, stake: top.stake.toString(), total: (await read("totalStaked")).toString(), complete };
  });
}

/** Every factory token has this exact code, no owner and no pause, so one rule score covers them all. */
export const factoryScore = runRules({ bytecode: fixedSupplyToken.deployedBytecode, implementation: null, proxyKind: null, owner: null, paused: null, erc20: { name: "x", symbol: "x", decimals: 18, totalSupply: "1" } }).score;
