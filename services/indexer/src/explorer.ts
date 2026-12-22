import { EXPLORER } from "@ghostbyte/shared/chain";

/** Newest page of ERC-20 tokens as indexed by the Blockscout explorer. */
export async function readExplorerTokens() {
  const res = await fetch(`${EXPLORER}/api/v2/tokens?type=ERC-20`, { signal: AbortSignal.timeout(9000), redirect: "error" });
  if (!res.ok) throw new Error("Explorer unavailable");
  const data = (await res.json()) as { items: { address_hash: string; name: string | null; symbol: string | null; holders_count: string | null }[] };
  return data.items.slice(0, 40).map((t) => ({ address: t.address_hash, name: (t.name ?? "Unnamed").slice(0, 60), symbol: (t.symbol ?? "-").slice(0, 12), holders: Number(t.holders_count ?? 0) }));
}
