"use client";
import { AnimatePresence, motion } from "motion/react";
import { BookOpen, ChevronDown, CircleCheck, KeyRound, ScanSearch, ShieldAlert, Wallet } from "lucide-react";
import { useState } from "react";
import { useProgress } from "@/components/session";
import { NO_ACTIVITY, useStored, type Activity } from "@/components/storage";
import { useToast } from "@/components/toast";
import { LESSONS } from "@ghostbyte/shared/academy";
import { Button, PageHeader, Panel, Reveal, api } from "@ghostbyte/ui/ui";

const ICONS = { wallet: Wallet, contract: KeyRound, risk: ShieldAlert, scanner: ScanSearch } as Record<string, React.ElementType>;

export default function Academy() {
  const [, setA] = useStored<Activity>("activity", NO_ACTIVITY);
  const { activity: a, refresh } = useProgress();
  const toast = useToast();
  const answer = async (id: string, n: number) => {
    try {
      if (!(await api<{ correct: boolean }>("/api/academy/check", { id, answer: n })).correct) return setWrong(id + n);
      setWrong("");
      setA((v) => ((v.lessons ?? []).includes(id) ? v : { ...v, lessons: [...(v.lessons ?? []), id] }));
      await refresh();
    } catch (e) { toast((e as Error).message, "error"); }
  };
  const [open, setOpen] = useState("wallet");
  const [wrong, setWrong] = useState("");
  const passed = a.lessons ?? [];
  return (
    <>
      <PageHeader icon={BookOpen} title="Ghost Academy" text={`Four short lessons. ${passed.length} of ${LESSONS.length} passed.`} />
      <div className="space-y-3">{LESSONS.map((l, i) => { const Icon = ICONS[l.id]!; return (
        <Reveal key={l.id} delay={i * 0.06}>
          <Panel>
            <button aria-expanded={open === l.id} onClick={() => { setOpen(open === l.id ? "" : l.id); setWrong(""); }} className="flex w-full items-center gap-3 text-left"><Icon className="size-6 shrink-0 text-neon" /><span className="flex-1 font-display font-bold">{l.title}</span>{passed.includes(l.id) && <CircleCheck className="size-5 text-neon" />}<motion.span animate={{ rotate: open === l.id ? 180 : 0 }}><ChevronDown className="size-4" /></motion.span></button>
            <AnimatePresence initial={false}>{open === l.id && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <p className="mt-4 text-sm text-mute">{l.body}</p><p className="mt-4 mb-2 text-sm font-semibold">{l.q}</p>
                <div className="flex flex-wrap gap-2 py-1">{l.options.map((o, n) => <motion.div key={o} animate={wrong === l.id + n ? { x: [0, -8, 8, -4, 0] } : {}}><Button variant="ghost" onClick={() => answer(l.id, n)}>{o}</Button></motion.div>)}</div>
                {passed.includes(l.id) && <p className="mt-2 text-xs text-neon">Passed.</p>}
                {wrong.startsWith(l.id) && <p className="mt-2 text-xs text-rose-400">Not quite. Read the lesson again and retry.</p>}
              </motion.div>
            )}</AnimatePresence>
          </Panel>
        </Reveal>
      ); })}</div>
    </>
  );
}
