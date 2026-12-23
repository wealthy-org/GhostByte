import { EXPLORER } from "@ghostbyte/shared/chain";

const PAGE_KEYS = ["contract_address_hash", "fiat_value", "holders_count", "is_name_null", "market_cap", "name", "items_count", "value"];

/** Only known paging fields go back to the explorer, and always to the same fixed address. */
export function pageQuery(cursor?: string) {
  const query = new URLSearchParams({ type: "ERC-20" });
  if (!cursor || cursor.length > 600) return query;
  try {
    const params = JSON.parse(Buffer.from(cursor, "base64url").toString()) as Record<string, unknown>;
    for (const key of PAGE_KEYS) if (key in params) query.set(key, params[key] === null ? "" : String(params[key]).slice(0, 120));
  } catch { /* a bad cursor gives the first page */ }
  return query;
}

/** One page of ERC-20 tokens as indexed by the Blockscout explorer. */
export async function readExplorerTokens(cursor?: string) {
  const res = await fetch(`${EXPLORER}/api/v2/tokens?${pageQuery(cursor)}`, { signal: AbortSignal.timeout(9000), redirect: "error" });
  if (!res.ok) throw new Error("Explorer unavailable");
  const data = (await res.json()) as {
    items: { address_hash: string; name: string | null; symbol: string | null; holders_count: string | null }[];
    next_page_params: object | null;
  };
  return {
    tokens: data.items.slice(0, 50).map((t) => ({ address: t.address_hash, name: (t.name ?? "Unnamed").slice(0, 60), symbol: (t.symbol ?? "-").slice(0, 12), holders: Number(t.holders_count ?? 0) })),
    next: data.next_page_params ? Buffer.from(JSON.stringify(data.next_page_params)).toString("base64url") : null,
  };
}
