"use client";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, CircleCheck, CircleHelp, Search, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { riskLabel, type Finding } from "@ghostbyte/scanner/rules";
import type { ScanReport } from "@ghostbyte/scanner/scan";
import { TokenPicker } from "./token-picker";
import { track } from "./storage";
import { Button, Counter, Panel, api } from "@ghostbyte/ui/ui";

export function useScan(view?: "shield") {
  const [report, setReport] = useState<ScanReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(async (address: string, blockNumber = "") => {
    setLoading(true); setError(""); setReport(null);
    try { setReport(await api<ScanReport>("/api/scans", { address, blockNumber, view })); track("scan"); }
    catch (e) { setError((e as Error).message); }
    setLoading(false);
  }, [view]);
  return { report, loading, error, run };
}

export function ScanForm({ run, loading, error }: { run: (a: string, b?: string) => void; loading: boolean; error: string }) {
  const [address, setAddress] = useState("");
  const [block, setBlock] = useState("");
  const [samples, setSamples] = useState<{ address: string; symbol: string }[]>([]);
  const started = useRef(false);

  useEffect(() => {
    api<{ tokens: { address: string; symbol: string }[] }>("/api/radar").then((d) => setSamples(d.tokens.slice(0, 4))).catch(() => {});
    const preset = new URLSearchParams(window.location.search).get("address");
    if (preset && !started.current) { started.current = true; setAddress(preset); run(preset); }
  }, [run]);

  return (
    <Panel className="mb-5">
      <form className="grid gap-3 sm:grid-cols-[1fr_11rem_auto]" onSubmit={(e) => { e.preventDefault(); run(address.trim(), block.trim()); }}>
        <input aria-label="Token contract address" className="field font-mono" placeholder="Token contract address (0x...)" value={address} onChange={(e) => setAddress(e.target.value)} />
        <input aria-label="Block number (optional, leave empty for now)" className="field font-mono" placeholder="Block (optional)" inputMode="numeric" value={block} onChange={(e) => setBlock(e.target.value.replace(/\D/g, ""))} />
        <Button type="submit" loading={loading} disabled={!address.trim()}><Search className="size-4" />Scan</Button>
      </form>
      <div className="mt-2 empty:hidden"><TokenPicker onPick={(picked) => { setAddress(picked); run(picked); }} /></div>
      {samples.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-mute">Try one of these:{samples.map((s) => <button key={s.address} onClick={() => { setAddress(s.address); run(s.address); }} className="border border-line px-2 py-1 transition hover:-translate-y-0.5 hover:border-neon hover:text-white">{s.symbol}</button>)}</div>}
      {error && <p role="alert" className="mt-3 text-sm text-rose-400">{error}</p>}
      {loading && <div className="relative mt-4 h-40 overflow-hidden border border-line"><div className="scanline" /><div className="grid-bg absolute inset-0" /><p className="absolute inset-0 grid place-items-center font-mono text-sm text-neon">Checking the token. This can take a few seconds.</p></div>}
    </Panel>
  );
}

export function Gauge({ score, unavailable = 0 }: { score: number; unavailable?: number }) {
  const color = score >= 60 ? "#fb7185" : score >= 25 ? "#fcd34d" : "#03fadb";
  const hex = "M60 6L107 33V87L60 114L13 87V33Z";
  return (
    <div className="mx-auto w-44">
      <div className="relative size-44">
        <svg viewBox="0 0 120 120" className="size-full"><path d={hex} fill="none" stroke="#12323a" strokeWidth="7" /><motion.path d={hex} fill="none" stroke={color} strokeWidth="7" initial={{ pathLength: 0 }} animate={{ pathLength: score / 100, opacity: score ? 1 : 0 }} transition={{ duration: 1.3, ease: "easeOut" }} /></svg>
        <div className="absolute inset-0 grid place-content-center text-center"><div className="font-display text-4xl font-bold" style={{ color }}><Counter to={score} /></div><div className="text-xs text-mute">risk out of 100</div></div>
      </div>
      <p className="mt-2 text-center text-sm font-semibold" style={{ color }}>{riskLabel(score)}</p>
      {unavailable > 0 && <p className="mt-1 text-center text-xs text-mute">{unavailable} check{unavailable === 1 ? "" : "s"} had no data</p>}
    </div>
  );
}

const ORDER = { flag: 0, unavailable: 1, pass: 2 };
export const byStatus = (findings: Finding[]) => [...findings].sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.weight - a.weight);

const severity = { high: "text-rose-300 border-rose-400/40", medium: "text-amber-200 border-amber-300/40", low: "text-sky-200 border-sky-300/40", info: "text-mute border-line" };
export const StatusIcon = ({ status }: { status: Finding["status"] }) => status === "pass" ? <CircleCheck className="size-5 shrink-0 text-neon" /> : status === "flag" ? <TriangleAlert className="size-5 shrink-0 text-rose-400" /> : <CircleHelp className="size-5 shrink-0 text-mute" />;

export function FindingRow({ finding: f, index, idle = false }: { finding: Finding; index: number; idle?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="border border-line bg-panel transition-colors hover:border-neon/50">
      <button aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-3 text-left text-sm">
        <StatusIcon status={f.status} /><span className="flex-1 font-medium">{f.title}</span>
        <span className={`border px-2 py-0.5 text-[11px] capitalize ${f.status === "flag" ? severity[f.severity] : severity.info}`}>{f.status === "flag" ? `${f.severity} risk` : f.status === "pass" ? "OK" : idle ? "Not run" : "No data"}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }}><ChevronDown className="size-4 text-mute" /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden"><div className="space-y-1.5 border-t border-line p-3 text-sm"><p>{f.explanation}</p><p className="font-mono text-xs break-all text-neon">What we found: {f.evidence}</p><p className="text-xs text-mute">What this cannot tell: {f.limitation}</p><p className="text-xs text-mute">{f.weight ? `Adds ${f.weight} points to the risk score.` : "Adds no points to the risk score."}</p></div></motion.div>}
      </AnimatePresence>
    </motion.div>
  );
}
