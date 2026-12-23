"use client";
import { Compass, ScanSearch } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { TokenIcon } from "@/components/token-icon";
import { useToast } from "@/components/toast";
import { Button, Empty, PageHeader, Panel, api } from "@ghostbyte/ui/ui";
import { short } from "@ghostbyte/shared/chain";
import type { Launch } from "@ghostbyte/shared/types";

type Item = Launch & { logo?: string; weth: number | null; locked: number | null; warnings: string[]; holdersKnown: boolean; score: number };
const badge = "border px-2 py-0.5 text-[11px]";

/** Every token from the factory, newest first. No ranking and no buy button, on purpose. */
export default function Explore() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [filter, setFilter] = useState<"all" | "lock" | "pool">("all");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const toast = useToast();

  const load = useCallback(async (offset: number) => {
    setBusy(true); setFailed(false);
    try {
      const d = await api<{ tokens: Item[]; next: number | null }>(`/api/explore?offset=${offset}`);
      setItems((old) => (offset ? [...(old ?? []), ...d.tokens] : d.tokens)); setNext(d.next);
    } catch (e) { toast((e as Error).message, "error"); setFailed(true); setItems((old) => old ?? []); }
    setBusy(false);
  }, [toast]);
  useEffect(() => { void load(0); }, [load]);

  const shown = (items ?? []).filter((t) => (filter === "lock" ? !!t.locked : filter === "pool" ? !!t.weth : true));
  return (
    <>
      <PageHeader icon={Compass} title="Explore" text="Tokens launched through the GHOSTBYTE factory, newest first. Testnet: anyone can launch, and a listing is not an endorsement." />
      <div className="mb-4 flex flex-wrap gap-3">
        {([["all", "Newest"], ["lock", "Has lock"], ["pool", "Has pool"]] as const).map(([id, label]) => <Button key={id} variant={filter === id ? "solid" : "ghost"} onClick={() => setFilter(id)}>{label}</Button>)}
      </div>
      <Panel>
        {items === null ? <div className="space-y-3">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-14" />)}</div>
          : !shown.length ? <Empty icon={Compass} title="Nothing to show">{failed ? <button className="underline" onClick={() => void load(0)}>Retry</button> : "No tokens match this filter."}</Empty>
          : shown.map((t) => (
            <Link key={t.token} href={`/token/${t.token}`} className="group flex flex-wrap items-center gap-3 border-b border-line py-3 last:border-0">
              <TokenIcon address={t.token} image={t.logo} />
              <span className="min-w-0 flex-1 basis-40"><span className="block truncate font-semibold group-hover:text-neon">{t.name} <span className="text-neon">{t.symbol}</span></span><span className="font-mono text-xs text-mute">{short(t.token, 6)} · {new Date(t.time).toLocaleDateString("en-US", { dateStyle: "medium" })}</span></span>
              <span className="flex flex-wrap gap-2">
                <span className={`${badge} border-line`}>Rules {t.score}/100</span>
                {t.logo && <span className={`${badge} border-line`}>Logo on-chain</span>}
                {t.locked ? <span className={`${badge} border-neon/40 text-neon`}>Locked {t.locked}%</span> : null}
                {t.weth ? <span className={`${badge} border-line`}>Has pool</span> : t.weth === 0 ? <span className={`${badge} border-line text-mute`}>No pool</span> : null}
              </span>
              <ScanSearch className="size-4 text-mute group-hover:text-neon" />
              {(t.warnings.length > 0 || !t.holdersKnown) && <span className="basis-full text-xs text-amber-200">{[...t.warnings, ...(t.holdersKnown ? [] : ["Holder data is unavailable right now."])].join(" ")}</span>}
            </Link>
          ))}
        {next !== null && <div className="mt-3 text-center"><Button variant="ghost" loading={busy} onClick={() => void load(next)}>Load more</Button></div>}
      </Panel>
    </>
  );
}
