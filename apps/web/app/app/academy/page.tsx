"use client";
import { AnimatePresence, motion } from "motion/react";
import { BookOpen, ChevronDown, CircleCheck, KeyRound, ScanSearch, ShieldAlert, Wallet } from "lucide-react";
import { useState } from "react";
import { NO_ACTIVITY, useStored, type Activity } from "@/components/storage";
import { Button, PageHeader, Panel, Reveal } from "@ghostbyte/ui/ui";

const LESSONS = [
  { id: "wallet", icon: Wallet, title: "Wallets and signatures", body: "A wallet holds the keys that control your address. Signing approves an action. Read what you sign, and check the network before you confirm.", q: "Who should know your seed phrase?", options: ["Only you", "Support staff", "The dApp"], answer: 0 },
  { id: "contract", icon: KeyRound, title: "Smart contracts and permissions", body: "A token is a contract. Functions such as mint, pause or blacklist give extra power to whoever can call them. A proxy lets the logic be replaced.", q: "What can an active mint function do?", options: ["Lower gas", "Create more supply", "Verify source code"], answer: 1 },
  { id: "risk", icon: ShieldAlert, title: "DeFi risk basics", body: "Thin liquidity, concentrated holders and privileged functions are warning signs. No score can remove market risk.", q: "A low risk score means a token is...", options: ["Guaranteed safe", "Sure to gain value", "Showing few of the signals checked"], answer: 2 },
  { id: "scanner", icon: ScanSearch, title: "Using the scanner and testnet", body: "Each report records the block, sources and limits. Unavailable data is not a pass. Testnet tokens have no real value.", q: "What does 'unavailable' mean?", options: ["The check passed", "There was no data to judge", "The token is a scam"], answer: 1 },
];

export default function Academy() {
  const [a, setA] = useStored<Activity>("activity", NO_ACTIVITY);
  const [open, setOpen] = useState("wallet");
  const [wrong, setWrong] = useState("");
  const passed = a.lessons ?? [];
  return (
    <>
      <PageHeader icon={BookOpen} title="Ghost Academy" text={`Four short lessons. ${passed.length} of ${LESSONS.length} passed.`} />
      <div className="space-y-3">{LESSONS.map((l, i) => (
        <Reveal key={l.id} delay={i * 0.06}>
          <Panel>
            <button aria-expanded={open === l.id} onClick={() => { setOpen(open === l.id ? "" : l.id); setWrong(""); }} className="flex w-full items-center gap-3 text-left"><l.icon className="size-6 shrink-0 text-neon" /><span className="flex-1 font-display font-bold">{l.title}</span>{passed.includes(l.id) && <CircleCheck className="size-5 text-neon" />}<motion.span animate={{ rotate: open === l.id ? 180 : 0 }}><ChevronDown className="size-4" /></motion.span></button>
            <AnimatePresence initial={false}>{open === l.id && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <p className="mt-4 text-sm text-mute">{l.body}</p><p className="mt-4 mb-2 text-sm font-semibold">{l.q}</p>
                <div className="flex flex-wrap gap-2 py-1">{l.options.map((o, n) => <motion.div key={o} animate={wrong === l.id + n ? { x: [0, -8, 8, -4, 0] } : {}}><Button variant={passed.includes(l.id) && n === l.answer ? "solid" : "ghost"} onClick={() => { if (n !== l.answer) return setWrong(l.id + n); setWrong(""); if (!passed.includes(l.id)) setA((v) => ({ ...v, lessons: [...(v.lessons ?? []), l.id] })); }}>{o}</Button></motion.div>)}</div>
                {wrong.startsWith(l.id) && <p className="mt-2 text-xs text-rose-400">Not quite. Read the lesson again and retry.</p>}
              </motion.div>
            )}</AnimatePresence>
          </Panel>
        </Reveal>
      ))}</div>
    </>
  );
}
