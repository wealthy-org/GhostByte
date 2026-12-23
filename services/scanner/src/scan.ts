import { keccak256, parseAbi, type Address, type Hex, type PublicClient } from "viem";
import { EXPLORER, publicClient } from "@ghostbyte/shared/chain";
import { fixedSupplyToken } from "@ghostbyte/shared/artifacts";
import { warningsFor } from "./warnings";
import { reviewSource, type SourceNote } from "./source";
import { readLiquidity, type Liquidity } from "./liquidity";
import { runRules, type Facts, type Finding } from "./rules";

const abi = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function owner() view returns (address)",
  "function paused() view returns (bool)",
]);

const IMPL_SLOT = "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc";
const BEACON_SLOT = "0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50";

export type Holder = { address: string; share: number; isContract: boolean };
export type ScanReport = {
  id: string; chainId: number; address: Address; blockNumber: string; blockTime: string; scannedAt: string; codeHash: Hex;
  /** The exact code of a GHOSTBYTE factory token. Missing on reports saved earlier. */
  fixedSupply?: boolean;
  token: Facts["erc20"]; owner: string | null; paused: boolean | null; score: number; findings: Finding[];
  holders: { available: boolean; source: string; top: Holder[] };
  liquidity: Liquidity;
  warnings: string[];
  /** Null when no verified source could be read. */
  sourceReview: { address: string; files: number; notes: SourceNote[] } | null;
  sourceVerified: boolean | null;
  sources: string[]; limitations: string[];
};

const slotAddress = (value?: Hex) => (value && BigInt(value) !== 0n ? (`0x${value.slice(-40)}` as Address) : null);

export async function collectFacts(client: PublicClient, address: Address, blockNumber: bigint): Promise<Facts | null> {
  const bytecode = await client.getCode({ address, blockNumber });
  if (!bytecode || bytecode === "0x") return null;

  const read = <T>(functionName: "name" | "symbol" | "decimals" | "totalSupply" | "owner" | "paused") =>
    client.readContract({ address, abi, functionName, blockNumber }).then((v) => v as T).catch(() => null);

  const [name, symbol, decimals, totalSupply, owner, paused, implSlot, beaconSlot] = await Promise.all([
    read<string>("name"), read<string>("symbol"), read<number>("decimals"), read<bigint>("totalSupply"),
    read<string>("owner"), read<boolean>("paused"),
    client.getStorageAt({ address, slot: IMPL_SLOT, blockNumber }),
    client.getStorageAt({ address, slot: BEACON_SLOT, blockNumber }),
  ]);

  let proxyKind: Facts["proxyKind"] = null;
  let target = slotAddress(implSlot);
  const clone = bytecode.toLowerCase().match(/^0x363d3d373d3d3d363d73([0-9a-f]{40})5af4/);
  if (target) proxyKind = "EIP-1967";
  else if (clone) { proxyKind = "EIP-1167"; target = `0x${clone[1]}`; }
  else {
    const beacon = slotAddress(beaconSlot);
    if (beacon) {
      proxyKind = "EIP-1967 beacon";
      target = await client.readContract({ address: beacon, abi: parseAbi(["function implementation() view returns (address)"]), functionName: "implementation", blockNumber }).catch(() => null);
    }
  }
  const implCode = target ? await client.getCode({ address: target, blockNumber }) : undefined;

  return {
    bytecode,
    implementation: target && implCode ? { address: target, bytecode: implCode } : null,
    proxyKind, owner, paused,
    erc20: { name: name?.slice(0, 80) ?? null, symbol: symbol?.slice(0, 20) ?? null, decimals, totalSupply: totalSupply?.toString() ?? null },
  };
}

async function explorer<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${EXPLORER}/api/v2${path}`, { signal: AbortSignal.timeout(8000), cache: "no-store", redirect: "error" });
    return res.ok ? ((await res.json()) as T) : null;
  } catch { return null; }
}

type Source = { is_verified?: boolean; source_code?: string; file_path?: string; additional_sources?: { file_path: string; source_code: string }[] };

export class ScanError extends Error {}

export async function scanToken(address: Address, atBlock?: bigint): Promise<ScanReport> {
  const client = publicClient() as PublicClient;
  const block = await client.getBlock(atBlock === undefined ? {} : { blockNumber: atBlock });
  const facts = await collectFacts(client, address, block.number);
  if (!facts) throw new ScanError("No contract code at this address on Robinhood Chain Testnet at the selected block.");
  const result = runRules(facts);
  const { score } = result;
  const codeHash = keccak256(facts.bytecode as Hex);
  // The exact GHOSTBYTE bytecode is known to have no owner and no pause, so these are not "no data".
  const fixedSupply = codeHash === keccak256(fixedSupplyToken.deployedBytecode as Hex);
  const findings = fixedSupply
    ? result.findings.map((f) => (f.status === "unavailable" && (f.id === "owner" || f.id === "paused")
      ? { ...f, status: "pass" as const, evidence: "The bytecode matches the GHOSTBYTE fixed-supply token, which has no owner and no pause." }
      : f))
    : result.findings;

  const [holderData, contractData, [liquidity]] = await Promise.all([
    explorer<{ items: { address: { hash: string; is_contract: boolean }; value: string }[] }>(`/tokens/${address}/holders`),
    explorer<Source>(`/smart-contracts/${address}`),
    readLiquidity(client, [{ address, decimals: facts.erc20.decimals }], block.number),
  ]);
  // For proxies, the logic worth reading is the implementation.
  const target = facts.implementation?.address;
  const code = target ? await explorer<Source>(`/smart-contracts/${target}`) : contractData;
  const files = code?.is_verified && code.source_code
    ? [{ path: code.file_path || "contract", code: code.source_code }, ...(code.additional_sources ?? []).map((s) => ({ path: s.file_path, code: s.source_code }))]
    : [];
  const sourceReview = files.length ? { address: target ?? address, files: files.length, notes: reviewSource(files) } : null;
  const supply = BigInt(facts.erc20.totalSupply ?? "0");
  const top = holderData && supply > 0n
    ? holderData.items.slice(0, 5).map((h) => ({ address: h.address.hash, isContract: h.address.is_contract, share: Number((BigInt(h.value) * 10_000n) / supply) / 100 }))
    : [];

  return {
    id: `${block.number}-${address.toLowerCase()}`,
    chainId: client.chain!.id, address,
    blockNumber: block.number.toString(),
    blockTime: new Date(Number(block.timestamp) * 1000).toISOString(),
    scannedAt: new Date().toISOString(),
    codeHash, fixedSupply,
    token: facts.erc20, owner: facts.owner, paused: facts.paused, score, findings,
    holders: { available: top.length > 0, source: "Blockscout explorer index (current, not pinned to the scan block)", top },
    liquidity: liquidity!,
    warnings: warningsFor({ address, name: facts.erc20.name, symbol: facts.erc20.symbol, topHolders: top, pooledWeth: liquidity!.available ? liquidity!.weth : null }),
    sourceReview,
    sourceVerified: contractData ? Boolean(contractData.is_verified) : null,
    sources: ["Public RPC: rpc.testnet.chain.robinhood.com", "Explorer API: explorer.testnet.chain.robinhood.com"],
    limitations: ["Static bytecode and text matching only. No execution traces, and the source review is not an audit.", "Holder data, source status and liquidity do not affect the score.", "Liquidity covers only WETH pools on the listed third-party DEXs. Pool balances are not tradable depth.", "The public RPC may not serve state for old blocks."],
  };
}
