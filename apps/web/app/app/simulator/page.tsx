"use client";
import { motion } from "motion/react";
import { Fuel, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { track } from "@/components/storage";
import { LockForm } from "@/components/vesting";
import { useToast } from "@/components/toast";
import { Button, Field, PageHeader, Panel, api } from "@ghostbyte/ui/ui";
import { defaultAllocations, unlockedAt, type Allocation } from "@ghostbyte/shared/simulate";

const MONTHS = 48;
const x = (m: number) => 40 + (m / MONTHS) * 540;
const y = (p: number) => 200 - (p / 100) * 180;
type Gas = { costEth: string; gas: string; blockNumber: string; assumptions: string[] };

export default function Simulator() {
  const [list, setList] = useState(defaultAllocations);
  const [supply, setSupply] = useState("1000000");
  const [month, setMonth] = useState(12);
  const [gas, setGas] = useState<Gas | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const total = list.reduce((s, a) => s + a.percent, 0);
  const valid = total === 100;
  const unlocked = Math.min(100, unlockedAt(list, month));
  const path = Array.from({ length: MONTHS + 1 }, (_, m) => `${m ? "L" : "M"}${x(m)} ${y(Math.min(100, unlockedAt(list, m)))}`).join("");
  const set = (id: string, key: "percent" | "cliff" | "vesting", v: number) => setList((l) => l.map((a: Allocation) => (a.id === id ? { ...a, [key]: v } : a)));
  let offset = 0;

  const estimate = async () => {
    setBusy(true);
    try { setGas(await api<Gas>("/api/simulations", { name: "Simulation", symbol: "SIM", supply })); track("simulate"); }
    catch (e) { toast((e as Error).message, "error"); }
    setBusy(false);
  };

  return (
    <>
      <PageHeader icon={SlidersHorizontal} title="Ghost Simulator" text="Preview distribution and unlock schedules. This is planning only: the token contract does not enforce vesting, and nothing here predicts price." />
      <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
        <Panel>
          <div className="space-y-5">
            {list.map((a) => (
              <div key={a.id}>
                <div className="flex justify-between text-sm"><span className="flex items-center gap-2"><span className="hex size-3" style={{ background: a.color }} />{a.label}</span><span className="font-mono">{a.percent}%</span></div>
                <input aria-label={`${a.label} percent`} type="range" min={0} max={100} value={a.percent} onChange={(e) => set(a.id, "percent", +e.target.value)} className="w-full" style={{ accentColor: a.color }} />
                <div className="flex flex-wrap gap-4 text-xs text-mute">{(["cliff", "vesting"] as const).map((k) => <label key={k} className="flex items-center gap-2 capitalize">{k} (months)<input type="number" min={0} max={48} value={a[k]} onChange={(e) => set(a.id, k, Math.max(0, Math.min(48, +e.target.value || 0)))} className="field !w-16 !py-1" /></label>)}</div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel className="text-center">
          <svg viewBox="0 0 42 42" className="mx-auto size-48 -rotate-90" role="img" aria-label="Allocation chart">
            <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#12323a" strokeWidth="6" />
            {list.map((a) => { const start = offset; offset += a.percent; return <motion.circle key={a.id} cx="21" cy="21" r="15.9155" fill="none" stroke={a.color} strokeWidth="6" initial={{ strokeDasharray: "0 100" }} animate={{ strokeDasharray: `${a.percent} ${100 - a.percent}`, strokeDashoffset: -start }} />; })}
          </svg>
          <p className={`mt-3 font-display text-2xl font-bold ${valid ? "text-neon" : "text-rose-400"}`}>{total}%</p>
          <p className="text-xs text-mute">{valid ? "Allocation is complete." : "Allocation must add up to exactly 100%."}</p>
        </Panel>
      </div>
      <Panel className="mt-4">
        <h2 className="font-bold">Unlock schedule</h2>
        <svg viewBox="0 0 600 225" className="mt-2 w-full" role="img" aria-label="Unlocked supply over 48 months">
          {[0, 25, 50, 75, 100].map((p) => <g key={p}><line x1="40" x2="580" y1={y(p)} y2={y(p)} stroke="#12323a" /><text x="32" y={y(p) + 4} textAnchor="end" fontSize="10" fill="#8aa7ad">{p}%</text></g>)}
          {[0, 12, 24, 36, 48].map((m) => <text key={m} x={x(m)} y="219" textAnchor="middle" fontSize="10" fill="#8aa7ad">M{m}</text>)}
          <motion.path initial={false} animate={{ d: `${path}L${x(MONTHS)} 200L40 200Z` }} fill="rgba(3,250,219,.12)" />
          <motion.path initial={{ pathLength: 0, d: path }} animate={{ pathLength: 1, d: path }} transition={{ duration: 0.8 }} fill="none" stroke="#03fadb" strokeWidth="2.5" />
          <motion.circle r="5" fill="#fff" initial={false} animate={{ cx: x(month), cy: y(unlocked) }} />
        </svg>
        <input aria-label="Month" type="range" min={0} max={MONTHS} value={month} onChange={(e) => setMonth(+e.target.value)} className="w-full accent-[#03fadb]" />
        <p className="text-sm">Month {month}: <span className="font-mono text-neon">{unlocked.toFixed(1)}%</span> unlocked, about <span className="font-mono">{Math.round((Number(supply || 0) * unlocked) / 100).toLocaleString("en-US")}</span> tokens.</p>
      </Panel>
      <Panel className="mt-4">
        <h2 className="mb-1 font-bold">Lock this schedule on-chain</h2>
        <p className="mb-3 text-xs text-mute">Uses the vesting vault. Amounts come from the total supply below and your percentages. Fill in a wallet for each share you want to lock.</p>
        {valid ? <LockForm preset={list.map((a) => ({ label: a.label, beneficiary: "", amount: String(Math.floor((Number(supply || 0) * a.percent) / 100)), cliff: a.cliff, vesting: a.vesting }))} /> : <p className="text-sm text-rose-400">Allocation must add up to 100% first.</p>}
      </Panel>
      <Panel className="mt-4">
        <h2 className="mb-3 flex items-center gap-2 font-bold"><Fuel className="size-5 text-neon" />Deployment gas</h2>
        <div className="flex flex-wrap items-end gap-3"><Field label="Total supply"><input className="field font-mono" value={supply} onChange={(e) => { setSupply(e.target.value.replace(/\D/g, "").slice(0, 15)); setGas(null); }} /></Field><Button loading={busy} onClick={estimate}>Estimate now</Button></div>
        {gas && <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 text-sm"><p className="font-display text-2xl font-bold text-neon">{Number(gas.costEth).toFixed(7)} ETH</p><p className="text-mute">{Number(gas.gas).toLocaleString("en-US")} gas at block {gas.blockNumber}</p>{gas.assumptions.map((a) => <p key={a} className="text-xs text-mute">{a}</p>)}</motion.div>}
      </Panel>
    </>
  );
}
