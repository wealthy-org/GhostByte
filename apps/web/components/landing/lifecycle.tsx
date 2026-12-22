"use client";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@ghostbyte/ui/logo";

const STAGES = [
  { word: "Draft", title: "One sentence becomes a token", text: "The assistant fills name, symbol and supply with fixed rules. Every field stays yours to edit.", href: "/app/launch", cta: "Open Launch" },
  { word: "Simulate", title: "Shape the supply first", text: "Preview allocation, vesting over 48 months and the gas estimate before anything exists.", href: "/app/simulator", cta: "Open Simulator" },
  { word: "Inspect", title: "Read the permissions", text: "Bytecode and storage are checked at one block. Each flag comes with its evidence and limits.", href: "/app/scanner", cta: "Open AI Scanner" },
  { word: "Sign", title: "Only you can deploy", text: "Your wallet signs. Keys never leave it, and the token has no owner and no mint.", href: "/app/launch", cta: "Review a launch" },
  { word: "Watch", title: "Notice when things change", text: "Track owner, supply, code and pause state while the page is open.", href: "/app/alerts", cta: "Open Alerts" },
];

function Typing({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setN((v) => (v > text.length + 14 ? 0 : v + 1)), 70); return () => clearInterval(t); }, [text]);
  return <>{text.slice(0, n)}<span className="animate-pulse text-neon">_</span></>;
}

/** The artwork around the token changes with the stage. */
function Orbit({ stage }: { stage: number }) {
  if (stage === 0) return (
    <div className="absolute inset-x-0 bottom-0 mx-auto w-64 border border-line bg-ink/90 p-3 font-mono text-xs"><p className="min-h-8"><Typing text="A token called Night Owl, 5 million supply" /></p></div>
  );
  if (stage === 1) return (
    <svg viewBox="0 0 200 200" className="absolute inset-0 size-full -rotate-90">
      {[[0.4, 0, "#03fadb"], [0.25, 0.41, "#38bdf8"], [0.2, 0.67, "#8aa7ad"], [0.11, 0.88, "#fcd34d"]].map(([len, start, color], i) => (
        <motion.circle key={i} cx="100" cy="100" r="88" fill="none" stroke={color as string} strokeWidth="9" pathLength={1} style={{ rotate: (start as number) * 360, transformOrigin: "100px 100px" }}
          initial={{ strokeDasharray: "0 1" }} animate={{ strokeDasharray: `${len} ${1 - (len as number)}` }} transition={{ duration: 0.9, delay: i * 0.18 }} />
      ))}
    </svg>
  );
  if (stage === 2) return (
    <>
      <div className="scanline z-10" />
      {["No mint", "No blacklist", "No fees", "No proxy"].map((t, i) => (
        <motion.span key={t} initial={{ opacity: 0, x: i % 2 ? 30 : -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.3 }} className={`cut-sm absolute flex items-center gap-1.5 bg-line px-2.5 py-1.5 text-xs ${["left-0 top-6", "right-0 top-16", "left-0 bottom-16", "right-0 bottom-6"][i]}`}><Check className="size-3.5 text-neon" />{t}</motion.span>
      ))}
    </>
  );
  if (stage === 3) return (
    <svg viewBox="0 0 260 60" className="absolute inset-x-0 bottom-0 mx-auto w-64">
      <motion.path d="M10 42c20-38 30-30 24-8s14 10 28-10 6 34 30 6 8 26 34 2 16 16 40-4 26 22 84 4" fill="none" stroke="#03fadb" strokeWidth="2.5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: [0, 1, 1] }} transition={{ duration: 3, repeat: Infinity, times: [0, 0.7, 1] }} />
    </svg>
  );
  return (
    <>
      {[0, 1, 2].map((i) => <motion.div key={i} className="absolute inset-0 rounded-full border border-neon" animate={{ scale: [0.4, 1.05], opacity: [0.8, 0] }} transition={{ repeat: Infinity, duration: 2.7, delay: i * 0.9 }} />)}
      <motion.div className="absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 0deg, rgba(3,250,219,.35), transparent 80deg)", scaleX: -1 }} animate={{ rotate: -360 }} transition={{ repeat: Infinity, duration: 3, ease: "linear" }} />
    </>
  );
}

export function Lifecycle() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const bar = useSpring(scrollYProgress, { stiffness: 130, damping: 28 });
  const [stage, setStage] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setStage(Math.min(STAGES.length - 1, Math.max(0, Math.floor(v * STAGES.length)))));
  const s = STAGES[stage];
  const jump = (i: number) => { const el = ref.current!; window.scrollTo({ top: el.offsetTop + ((i + 0.5) / STAGES.length) * (el.offsetHeight - window.innerHeight), behavior: "smooth" }); };

  return (
    <section ref={ref} aria-label="Token lifecycle" className="relative h-[420vh]">
      <div className="sticky top-16 flex h-[calc(100svh-4rem)] flex-col overflow-hidden">
        <AnimatePresence mode="popLayout">
          <motion.p key={s.word} aria-hidden initial={{ x: "30%", opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: "-30%", opacity: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="outline-text pointer-events-none absolute inset-x-0 top-1 text-center font-display text-[21vw] leading-none font-bold uppercase select-none lg:top-1/2 lg:-translate-y-1/2">{s.word}</motion.p>
        </AnimatePresence>
        <div className="relative mx-auto grid w-full max-w-6xl flex-1 content-center items-center gap-8 px-5 lg:grid-cols-2">
          <div className="relative mx-auto grid size-64 place-items-center sm:size-80 lg:order-2 lg:size-96">
            <AnimatePresence mode="wait"><motion.div key={stage} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.1 }} transition={{ duration: 0.25 }} className="absolute inset-0"><Orbit stage={stage} /></motion.div></AnimatePresence>
            <motion.div animate={{ rotateY: stage * 360 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="drop-shadow-[0_0_45px_rgba(3,250,219,.45)]"><Logo size={130} /></motion.div>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={stage} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.25 }} className="min-h-52 text-center lg:text-left">
              <p className="font-mono text-sm text-neon">Stage {stage + 1} of {STAGES.length}</p>
              <h2 className="mt-2 text-3xl font-bold sm:text-5xl">{s.title}</h2>
              <p className="mx-auto mt-3 max-w-md text-mute lg:mx-0">{s.text}</p>
              <Link href={s.href} className="group mt-5 inline-flex items-center gap-2 text-sm font-semibold text-neon">{s.cta}<ArrowRight className="size-4 transition-transform group-hover:translate-x-2" /></Link>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="relative mx-auto w-full max-w-6xl px-5 pb-6">
          <div className="h-px bg-line"><motion.div style={{ scaleX: bar }} className="h-full origin-left bg-neon" /></div>
          <div className="mt-3 grid grid-cols-5">{STAGES.map((x, i) => <button key={x.word} onClick={() => jump(i)} aria-current={i === stage ? "step" : undefined} className={`text-center font-display text-xs transition-colors sm:text-sm ${i === stage ? "text-neon" : "text-mute hover:text-white"}`}>{x.word}</button>)}</div>
        </div>
      </div>
    </section>
  );
}
