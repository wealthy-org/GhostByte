"use client";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Radar as RadarIcon, RefreshCw, ScanSearch } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { TokenIcon } from "@/components/token-icon";
import { useToast } from "@/components/toast";
import { Button, Empty, PageHeader, Panel, api } from "@ghostbyte/ui/ui";
import { short } from "@ghostbyte/shared/chain";
import type { Launch } from "@ghostbyte/shared/types";

type Row = { address: string; name: string; symbol: string; meta: string; time?: string; confirmed?: boolean; weth: number | null; volume: number | null; logo?: string };
const liquidity = (weth: number | null) => (weth === null ? "Liquidity unavailable" : weth === 0 ? "No pool" : `${weth.toLocaleString("en-US", { maximumFractionDigits: 2 })} WETH pooled`);
const volume = (weth: number | null) => (weth === null ? "Volume unavailable" : `24h volume ${weth.toLocaleString("en-US", { maximumFractionDigits: 3 })} WETH`);
const PAGE = 8;

export default function RadarPage() {
  const toast = useToast();
  const [tab, setTab] = useState<"network" | "launches">("network");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [updated, setUpdated] = useState("");
  const [note, setNote] = useState("");
  const [query, setQuery] = useState("");
  const [age, setAge] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(0);
  const [next, setNext] = useState<string | number | null>(null);
  const [more, setMore] = useState(false);

  const fetchRows = useCallback(async (after: string | number | null) => {
    if (tab === "network") {
      const d = await api<{ updatedAt: string; next: string | null; tokens: { address: string; name: string; symbol: string; holders: number; weth: number | null; volume: number | null }[] }>(`/api/radar${after ? `?cursor=${after}` : ""}`);
      return { updatedAt: d.updatedAt, next: d.next, note: "", rows: d.tokens.map((t): Row => ({ ...t, meta: `${t.holders.toLocaleString("en-US")} holders` })) };
    }
    const d = await api<{ updatedAt: string; next: number | null; factory: string | null; launches: (Launch & { weth: number | null; volume: number | null; logo?: string })[] }>(`/api/launches${after ? `?offset=${after}` : ""}`);
    return {
      updatedAt: d.updatedAt, next: d.next, note: d.factory ? "" : "No factory address is configured, so there are no factory events to show. See the README to deploy one.",
      rows: d.launches.map((l): Row => ({ address: l.token, name: l.name, symbol: l.symbol, time: l.time, confirmed: l.confirmed, meta: l.confirmed ? "Confirmed" : "Pending confirmations", weth: l.weth, volume: l.volume, logo: l.logo })),
    };
  }, [tab]);

  // Answers that arrive after a tab change or refresh are dropped.
  const run = useRef(0);
  const load = useCallback(async () => {
    const id = ++run.current;
    setRows(null); setNote(""); setNext(null); setMore(false);
    try {
      const d = await fetchRows(null);
      if (id !== run.current) return;
      setRows(d.rows); setNext(d.next); setNote(d.note); setUpdated(d.updatedAt);
    } catch (e) { if (id === run.current) { setRows([]); setNote((e as Error).message); } }
  }, [fetchRows]);
  const loadMore = async () => {
    const id = run.current;
    setMore(true);
    try {
      const d = await fetchRows(next);
      if (id !== run.current) return;
      setRows((old) => [...(old ?? []), ...d.rows.filter((r) => !old?.some((o) => o.address === r.address))]); setNext(d.next);
    } catch (e) { toast((e as Error).message, "error"); }
    if (id === run.current) setMore(false);
  };
  useEffect(() => { setPage(0); load(); }, [load]);

  const shown = (rows ?? []).filter((r) => `${r.name} ${r.symbol} ${r.address}`.toLowerCase().includes(query.toLowerCase())).filter((r) => status === "all" || r.confirmed === undefined || r.confirmed === (status === "confirmed")).filter((r) => age === "all" || !r.time || Date.now() - Date.parse(r.time) < Number(age) * 3_600_000);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));

  return (
    <>
      <PageHeader icon={RadarIcon} title="Ghost Radar" text="Liquidity and 24 hour volume come from WETH pools on third-party testnet DEXs, mostly Synthra. Tokens in the explorer index are third-party testnet tokens. A listing is not an endorsement." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex border border-line p-1">{([["network", "Explorer index"], ["launches", "GHOSTBYTE launches"]] as const).map(([id, l]) => <button key={id} onClick={() => setTab(id)} className={`relative px-3 py-1.5 text-sm ${tab === id ? "text-ink" : "text-mute"}`}>{tab === id && <motion.span layoutId="radar-tab" className="cut-sm absolute inset-0 bg-neon" />}<span className="relative font-medium">{l}</span></button>)}</div>
        <input aria-label="Filter tokens" className="field !w-52" placeholder="Filter by name or address" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
        {tab === "launches" && <select aria-label="Age" className="field !w-40" value={age} onChange={(e) => { setAge(e.target.value); setPage(0); }}><option value="all">Any age</option><option value="24">Last 24 hours</option><option value="168">Last 7 days</option></select>}
        {tab === "launches" && <select aria-label="Status" className="field !w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}><option value="all">Any status</option><option value="confirmed">Confirmed</option><option value="pending">Pending</option></select>}
        <Button variant="ghost" onClick={load}><RefreshCw className={`size-4 ${rows ? "" : "animate-spin"}`} />Refresh</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_15rem]">
        <Panel className="order-2 min-h-96 min-w-0 md:order-1">
          {!rows ? <div className="space-y-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-11" />)}</div>
            : shown.length === 0 ? <Empty icon={RadarIcon} title="Nothing to show">{note || "No tokens match this filter."}</Empty>
            : <AnimatePresence mode="popLayout">{shown.slice(page * PAGE, (page + 1) * PAGE).map((r, i) => (
              <motion.div key={r.address} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.04 }}>
                <Link href={`/app/scanner?address=${r.address}`} className="group flex items-center gap-3 border-b border-line py-2.5 transition-all hover:pl-2">
                  <TokenIcon address={r.address} image={r.logo} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{r.name} <span className="text-neon">{r.symbol}</span></span><span className="font-mono text-xs text-mute">{short(r.address, 6)}</span></span>
                  <span className="text-right text-xs text-mute">{r.meta}<span className={`block ${r.weth ? "text-neon" : ""}`}>{liquidity(r.weth)}</span>{r.weth !== 0 && <span className="block">{volume(r.volume)}</span>}</span><ScanSearch className="size-4 shrink-0 text-mute group-hover:text-neon" />
                </Link>
              </motion.div>
            ))}</AnimatePresence>}
          {shown.length > PAGE && <div className="mt-3 flex items-center justify-center gap-4 text-sm"><button aria-label="Previous page" disabled={!page} onClick={() => setPage(page - 1)} className="disabled:opacity-30"><ChevronLeft /></button>{page + 1} / {pages}<button aria-label="Next page" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="disabled:opacity-30"><ChevronRight /></button></div>}
          {next !== null && <div className="mt-3 text-center"><Button variant="ghost" loading={more} onClick={loadMore}>Load more tokens</Button></div>}
        </Panel>
        <Panel className="order-1 h-fit text-center md:order-2">
          <div aria-hidden className="relative mx-auto size-40 overflow-hidden rounded-full border border-neon/40">
            {[1, 2].map((i) => <span key={i} className="absolute rounded-full border border-neon/20" style={{ inset: i * 24 }} />)}
            <motion.span className="absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 0deg, rgba(3,250,219,.55), transparent 90deg)", scaleX: -1 }} animate={{ rotate: -360 }} transition={{ repeat: Infinity, duration: 3, ease: "linear" }} />
          </div>
          <p className="mt-3 text-xs text-mute">Updated {updated ? new Date(updated).toLocaleTimeString("en-US") : "-"}</p>
        </Panel>
      </div>
    </>
  );
}
