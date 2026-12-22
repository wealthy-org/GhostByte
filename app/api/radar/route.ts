import { EXPLORER } from "@/lib/chain";
import { fail, limited, ok } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Newest page of ERC-20 tokens as indexed by the Blockscout explorer. */
export async function GET(request: Request) {
  const blocked = limited(request, 30);
  if (blocked) return blocked;
  try {
    const res = await fetch(`${EXPLORER}/api/v2/tokens?type=ERC-20`, { signal: AbortSignal.timeout(9000), cache: "no-store" });
    if (!res.ok) throw new Error();
    const data = (await res.json()) as { items: { address_hash: string; name: string | null; symbol: string | null; holders_count: string | null }[] };
    return ok({ updatedAt: new Date().toISOString(), tokens: data.items.slice(0, 40).map((t) => ({ address: t.address_hash, name: (t.name ?? "Unnamed").slice(0, 60), symbol: (t.symbol ?? "-").slice(0, 12), holders: Number(t.holders_count ?? 0) })) });
  } catch {
    return fail("The explorer index is unavailable right now.", 502);
  }
}
