"use client";
/** Animated illustrations of each module. They use placeholder content, not market data. */
import { motion } from "motion/react";
import { BellRing, Check, CircleCheck, Lock, TriangleAlert } from "lucide-react";

const loop = (duration: number, delay = 0) => ({ repeat: Infinity, duration, delay, ease: "easeInOut" as const });

export function LaunchVisual() {
  return (
    <div className="space-y-3">
      {[["Name", "Night Owl"], ["Symbol", "OWL"], ["Supply", "5,000,000"]].map(([k, v], i) => (
        <div key={k} className="border border-line bg-ink p-3"><p className="text-xs text-mute">{k}</p>
          <motion.p className="overflow-hidden font-mono whitespace-nowrap" initial={{ width: 0 }} animate={{ width: ["0%", "100%", "100%"] }} transition={{ repeat: Infinity, duration: 5, delay: i * 0.5, times: [0, 0.3, 1] }}>{v}</motion.p></div>
      ))}
      <motion.div animate={{ scale: [1, 1.03, 1] }} transition={loop(2)} className="cut-sm bg-neon py-2.5 text-center text-sm font-semibold text-ink">Review and sign</motion.div>
    </div>
  );
}

export function ScannerVisual() {
  return (
    <div className="relative overflow-hidden">
      <div className="scanline z-10" />
      <div className="space-y-2 font-mono text-xs">
        {["6080604052348015600f57", "63a9059cbb1461004e5780", "63095ea7b31461007e5780", "6318160ddd146100ae5780", "6370a08231146100cc5780", "63dd62ed3e146100fc5780", "5b600080fd5b610068600480", "0360381019061006391906"].map((line, i) => (
          <motion.p key={line} className="truncate border border-line bg-ink px-3 py-2" animate={{ color: ["#55767d", "#03fadb", "#55767d"] }} transition={loop(2.4, i * 0.25)}>0x{line}</motion.p>
        ))}
      </div>
    </div>
  );
}

export function ShieldVisual() {
  return (
    <div className="space-y-2">
      {[["Supply can be increased", true], ["Addresses can be blocked", true], ["Proxy contract", false], ["Transfers can be paused", true], ["Self-destruct opcode", true]].map(([name, ok], i) => (
        <motion.div key={String(name)} initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.18 }} className="flex items-center gap-3 border border-line bg-ink p-3 text-sm">
          {ok ? <CircleCheck className="size-5 text-neon" /> : <motion.span animate={{ scale: [1, 1.25, 1] }} transition={loop(1.4)}><TriangleAlert className="size-5 text-amber-300" /></motion.span>}
          <span className="flex-1">{name}</span><span className="text-xs text-mute">{ok ? "No flag" : "Flagged"}</span>
        </motion.div>
      ))}
    </div>
  );
}

export function SimulatorVisual() {
  return (
    <div>
      <div className="flex h-52 items-end gap-2 border-b border-line">
        {[25, 30, 36, 45, 52, 60, 68, 77, 85, 92, 100].map((h, i) => <motion.div key={h} className="flex-1 bg-gradient-to-t from-neon/20 to-neon" initial={{ height: 0 }} whileInView={{ height: `${h}%` }} viewport={{ once: true }} transition={{ delay: i * 0.08, type: "spring" }} />)}
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-mute"><Lock className="size-4 text-neon" />Cliff and linear vesting, month by month</p>
    </div>
  );
}

export function RadarVisual() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-64 overflow-hidden rounded-full border border-neon/40">
      {[1, 2, 3].map((i) => <span key={i} className="absolute rounded-full border border-neon/20" style={{ inset: `${i * 12}%` }} />)}
      <motion.span className="absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 0deg, rgba(3,250,219,.55), transparent 90deg)", scaleX: -1 }} animate={{ rotate: -360 }} transition={{ repeat: Infinity, duration: 4, ease: "linear" }} />
      {[[30, 28], [68, 40], [55, 72], [25, 62]].map(([x, y], i) => <motion.span key={x} className="hex absolute size-3 bg-neon" style={{ left: `${x}%`, top: `${y}%` }} animate={{ opacity: [0.15, 1, 0.15], scale: [0.7, 1.3, 0.7] }} transition={loop(4, i)} />)}
    </div>
  );
}

export function AlertsVisual() {
  return (
    <div className="space-y-3">
      <motion.div animate={{ rotate: [0, -14, 12, -8, 0] }} transition={{ repeat: Infinity, duration: 1, repeatDelay: 2 }} className="hex mx-auto grid size-20 place-items-center bg-neon text-ink"><BellRing className="size-9" /></motion.div>
      {["Owner changed", "Total supply changed", "Contract code changed"].map((t, i) => (
        <motion.div key={t} animate={{ opacity: [0, 1, 1, 0], y: [16, 0, 0, -8] }} transition={{ repeat: Infinity, duration: 5, delay: i * 0.6, times: [0, 0.15, 0.8, 1] }} className="flex items-center gap-3 border border-line bg-ink p-3 text-sm"><Check className="size-4 text-neon" />{t}</motion.div>
      ))}
    </div>
  );
}
