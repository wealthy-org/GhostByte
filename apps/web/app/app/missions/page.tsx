"use client";
import { motion } from "motion/react";
import { ArrowRight, Circle, CircleCheck, Target } from "lucide-react";
import Link from "next/link";
import { AccountBar } from "@/components/account-bar";
import { useProgress } from "@/components/session";
import { missions } from "@/components/storage";
import { Counter, PageHeader, Panel, Reveal } from "@ghostbyte/ui/ui";

export default function Missions() {
  const progress = useProgress();
  const list = missions(progress.activity);
  const xp = list.filter((m) => m.done).reduce((s, m) => s + m.xp, 0);
  const max = list.reduce((s, m) => s + m.xp, 0);
  return (
    <>
      <PageHeader icon={Target} title="Ghost Missions" text="Your learning progress. Points are not money and do not lead to any free tokens or reward." />
      <AccountBar progress={progress} />
      <Panel className="mb-4"><div className="flex items-end justify-between"><span className="font-display text-3xl font-bold text-neon"><Counter key={xp} to={xp} suffix=" XP" /></span><span className="text-sm text-mute">{max} XP total</span></div><div className="mt-3 h-2 bg-line"><motion.div className="h-full bg-neon" initial={{ width: 0 }} animate={{ width: `${(xp / max) * 100}%` }} transition={{ duration: 1 }} /></div></Panel>
      <div className="space-y-2">{list.map((m, i) => <Reveal key={m.id} delay={i * 0.015}><Link href={m.href} className="group block"><Panel className="flex items-center gap-3">{m.done ? <CircleCheck className="size-5 shrink-0 text-neon" /> : <Circle className="size-5 shrink-0 text-mute" />}<span className={`flex-1 ${m.done ? "text-mute line-through" : ""}`}>{m.title}</span><span className="font-mono text-sm text-neon">{m.xp} XP</span><ArrowRight className="size-4 shrink-0 transition group-hover:translate-x-1" /></Panel></Link></Reveal>)}</div>
    </>
  );
}
