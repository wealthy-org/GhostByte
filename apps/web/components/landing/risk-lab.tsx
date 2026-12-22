"use client";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { ArrowRight, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { riskLabel, runRules } from "@ghostbyte/scanner/rules";
import { Logo } from "@ghostbyte/ui/logo";

// The same rule list and weights the scanner uses, read from an empty contract.
const RULES = runRules({ bytecode: "0x", implementation: null, proxyKind: null, owner: null, paused: null, erc20: { name: null, symbol: null, decimals: null, totalSupply: null } }).findings;
const WEIGHTS: Record<string, number> = { mint: 30, blacklist: 25, proxy: 25, selfdestruct: 25, fees: 20, upgrade: 20, paused: 20, erc20: 15, pause: 15, owner: 10, limits: 10, delegatecall: 10, withdraw: 5 };

export function RiskLab() {
  const [on, setOn] = useState<string[]>([]);
  const score = Math.min(100, on.reduce((sum, id) => sum + (WEIGHTS[id] ?? 0), 0));
  const color = score >= 60 ? "#fb7185" : score >= 25 ? "#fcd34d" : "#03fadb";
  const value = useMotionValue(0);
  const [shown, setShown] = useState(0);
  useMotionValueEvent(value, "change", (v) => setShown(Math.round(v)));
  useEffect(() => { const c = animate(value, score, { duration: 0.6 }); return () => c.stop(); }, [score, value]);
  const toggle = (id: string) => setOn((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <section className="mx-auto max-w-6xl px-5 py-28">
      <h2 className="max-w-3xl text-4xl font-bold sm:text-6xl">Build a bad token. <span className="text-mute">Watch the score react.</span></h2>
      <p className="mt-4 max-w-xl text-mute">Switch on powers a contract could hide. The weights are the ones the scanner really uses.</p>
      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_22rem]">
        <ul className="order-2 grid content-start gap-2 sm:grid-cols-2 lg:order-1">
          {RULES.map((r, i) => {
            const active = on.includes(r.id);
            return (
              <motion.li key={r.id} initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.035 }}>
                <button type="button" role="switch" aria-checked={active} onClick={() => toggle(r.id)} className={`group flex w-full items-center gap-3 border px-3 py-3 text-left text-sm transition-colors ${active ? "border-rose-400/70 bg-rose-400/10" : "border-line bg-ink/60 hover:border-neon/60"}`}>
                  <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${active ? "bg-rose-400" : "bg-line"}`}><motion.span layout transition={{ type: "spring", stiffness: 500, damping: 30 }} className={`absolute top-0.5 size-4 rounded-full bg-white ${active ? "right-0.5" : "left-0.5"}`} /></span>
                  <span className="min-w-0 flex-1">{r.id === "erc20" ? "ERC-20 interface missing" : r.title}</span>
                  <span className={`font-mono text-xs ${active ? "text-rose-300" : "text-mute"}`}>+{WEIGHTS[r.id]}</span>
                </button>
              </motion.li>
            );
          })}
        </ul>
        <div className="sticky top-16 z-10 order-1 self-start bg-ink/90 py-3 text-center backdrop-blur-md lg:top-24 lg:order-2 lg:bg-transparent lg:backdrop-blur-none">
          <div className="relative mx-auto grid size-44 place-items-center sm:size-64">
            <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
              <polygon points="50,3 90.7,26.5 90.7,73.5 50,97 9.3,73.5 9.3,26.5" fill="none" stroke="#12323a" strokeWidth="4" />
              <motion.polygon points="50,3 90.7,26.5 90.7,73.5 50,97 9.3,73.5 9.3,26.5" fill="none" strokeWidth="4" pathLength={1} initial={false} animate={{ strokeDasharray: `${score / 100} 1`, stroke: color }} />
            </svg>
            <motion.div key={score} animate={score >= 60 ? { x: [0, -7, 6, -4, 2, 0], filter: ["hue-rotate(0deg)", "hue-rotate(150deg)", "hue-rotate(0deg)"] } : { scale: [1.08, 1] }} transition={{ duration: 0.4 }}>
              <p className="font-display text-6xl font-bold sm:text-8xl" style={{ color }}>{shown}</p>
              <p className="text-xs text-mute">out of 100</p>
            </motion.div>
          </div>
          <AnimatePresence mode="wait"><motion.p key={riskLabel(score)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="mt-3 font-display text-xl font-bold" style={{ color }}>{riskLabel(score)}</motion.p></AnimatePresence>
          <div className="mt-4 flex justify-center gap-5 text-sm">
            <button onClick={() => setOn([])} disabled={!on.length} className="flex items-center gap-1.5 text-mute hover:text-white disabled:opacity-40"><RotateCcw className="size-4" />Reset</button>
            <Link href="/app/shield" className="group flex items-center gap-1.5 font-semibold text-neon">Read every rule<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></Link>
          </div>
          <p className="mt-3 hidden items-center justify-center gap-2 text-[11px] text-mute/70 lg:flex"><Logo size={14} />A demo of the weighting, not a scan of a real token.</p>
        </div>
      </div>
    </section>
  );
}
