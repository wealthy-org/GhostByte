"use client";
import { AnimatePresence, motion } from "motion/react";
import { Bell, BellRing, RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { NO_ALERTS, NO_WATCHED, useStored, type Alert, type Watched } from "@/components/storage";
import { useToast } from "@/components/toast";
import { Button, Empty, PageHeader, Panel, api } from "@/components/ui";
import { short } from "@/lib/chain";
import type { ScanReport } from "@/lib/scan";

const INTERVAL = 120_000;

export default function Alerts() {
  const [watched, setWatched] = useStored<Watched[]>("watched", NO_WATCHED);
  const [alerts, setAlerts] = useStored<Alert[]>("alerts", NO_ALERTS);
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const running = useRef(false);
  const current = useRef(watched);
  const toast = useToast();
  useEffect(() => { current.current = watched; }, [watched]);

  const check = useCallback(async () => {
    if (running.current) return;
    running.current = true; setBusy(true);
    let failed = 0;
    for (const item of current.current.slice(0, 10)) {
      try {
        const r = await api<ScanReport>("/api/scans", { address: item.address });
        const next = { owner: r.owner, supply: r.token.totalSupply, codeHash: r.codeHash, paused: r.paused, score: r.score, block: r.blockNumber };
        const changes = ([["owner", "Owner changed"], ["supply", "Total supply changed"], ["codeHash", "Contract code changed"], ["paused", "Pause state changed"], ["score", "Risk score changed"]] as const).filter(([k]) => item.snapshot[k] !== next[k]);
        if (changes.length) {
          const fresh = changes.map(([k, m]) => ({ key: `${item.address}:${k}:${next[k]}`, address: item.address, message: `${item.name}: ${m} (block ${r.blockNumber})`, time: new Date().toISOString() }));
          setAlerts((a) => [...fresh.filter((f) => !a.some((x) => x.key === f.key)), ...a].slice(0, 50));
          toast(`${item.name} has changes.`, "info");
        }
        setWatched((l) => l.map((w) => (w.address === item.address ? { ...w, snapshot: next } : w)));
      } catch { failed++; }
    }
    if (failed) toast(`${failed} token(s) could not be checked.`, "error");
    running.current = false; setBusy(false);
  }, [setAlerts, setWatched, toast]);

  useEffect(() => { if (!enabled) return; const t = setInterval(check, INTERVAL); return () => clearInterval(t); }, [enabled, check]);

  return (
    <>
      <PageHeader icon={Bell} title="Ghost Alerts" text="In-app alerts while this page is open. Liquidity, large-transfer, Telegram and Discord alerts are planned." />
      <div className="mb-4 flex flex-wrap items-center gap-4"><Button loading={busy} disabled={!watched.length} onClick={check}><RefreshCw className="size-4" />Check now</Button><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="accent-[#03fadb]" />Auto-check every 2 minutes</label></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-2 font-bold">Watchlist</h2>
          {!watched.length && <Empty icon={Bell} title="No tokens watched">Scan a token, then select Watch.</Empty>}
          <AnimatePresence>{watched.map((w) => <motion.div key={w.address} layout exit={{ opacity: 0, x: 40 }} className="flex items-center gap-3 border-t border-line py-2.5 text-sm"><span className="flex-1"><b>{w.name}</b><span className="ml-2 font-mono text-xs text-mute">{short(w.address)}</span><span className="block text-xs text-mute">Score {w.snapshot.score} at block {w.snapshot.block}</span></span><button aria-label={`Remove ${w.name}`} onClick={() => setWatched((l) => l.filter((x) => x.address !== w.address))} className="text-mute hover:text-rose-400"><Trash2 className="size-4" /></button></motion.div>)}</AnimatePresence>
        </Panel>
        <Panel>
          <div className="mb-2 flex justify-between"><h2 className="font-bold">Notifications</h2>{alerts.length > 0 && <button className="text-xs text-mute underline" onClick={() => setAlerts(() => [])}>Clear</button>}</div>
          {!alerts.length && <Empty icon={BellRing} title="All quiet">Detected changes appear here.</Empty>}
          {alerts.map((a) => <motion.div key={a.key} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3 border-t border-line py-2.5 text-sm"><BellRing className="size-4 shrink-0 text-amber-300" /><span>{a.message}<span className="block text-xs text-mute">{new Date(a.time).toLocaleString("en-US")}</span></span></motion.div>)}
        </Panel>
      </div>
    </>
  );
}
