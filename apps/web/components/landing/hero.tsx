"use client";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, ChevronDown, FileSearch, Rocket, ScanSearch, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RobinhoodLogo } from "@/components/brands";
import { Logo } from "@ghostbyte/ui/logo";
import { Button, Reveal } from "@ghostbyte/ui/ui";

const WORDS = ["Launch", "Analyze", "Simulate", "Monitor"];
const CHIPS = [
  { icon: Rocket, text: "Fixed supply", at: "left-0 top-6" },
  { icon: ScanSearch, text: "Block-pinned scans", at: "right-0 top-1/3" },
  { icon: ShieldCheck, text: "You sign everything", at: "left-4 bottom-8" },
];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const opacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.15]);
  const [word, setWord] = useState(0);
  useEffect(() => { const t = setInterval(() => setWord((v) => (v + 1) % WORDS.length), 2200); return () => clearInterval(t); }, []);

  return (
    <section ref={ref} className="relative overflow-hidden">
      <motion.div style={{ opacity }} className="relative mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[1.2fr_1fr]">
        <div>
          <Reveal><span className="inline-flex items-center gap-2 border border-line bg-panel/70 px-3 py-1.5 text-xs"><RobinhoodLogo size={18} />Robinhood Chain Testnet<span className="ml-1 size-2 animate-pulse rounded-full bg-neon" /></span></Reveal>
          <h1 className="mt-6 text-4xl leading-[1.05] font-bold sm:text-6xl">
            <span className="relative block h-[1.15em] overflow-hidden text-neon">
              <AnimatePresence mode="popLayout" initial={false}><motion.span key={word} className="block" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }} transition={{ type: "spring", stiffness: 160, damping: 22 }}>{WORDS[word]}</motion.span></AnimatePresence>
            </span>
            tokens with the risks in plain sight.
          </h1>
          <Reveal delay={0.15}><p className="mt-5 max-w-xl text-lg text-mute">GHOSTBYTE is a non-custodial launchpad and token intelligence toolkit. Create a fixed-supply token, check any contract against open rules, and keep watch after launch.</p></Reveal>
          <Reveal delay={0.25} className="mt-8 flex flex-wrap gap-3"><Button href="/app/launch">Launch a token<ArrowRight className="size-4" /></Button><Button href="/app/scanner" variant="ghost"><FileSearch className="size-4" />Scan a contract</Button></Reveal>
        </div>
        <motion.div style={{ y }} className="relative mx-auto grid h-80 w-full max-w-md place-items-center sm:h-[28rem]">
          {[0, 1, 2].map((i) => <motion.div key={i} className="hex absolute size-72 bg-neon/10 sm:size-96" animate={{ scale: [0.6, 1.1], opacity: [0.9, 0] }} transition={{ repeat: Infinity, duration: 3.6, delay: i * 1.2, ease: "easeOut" }} />)}
          <motion.div aria-hidden className="absolute size-64 rounded-full border border-dashed border-neon/30 sm:size-80" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 30, ease: "linear" }}><span className="hex absolute -top-2 left-1/2 size-4 bg-neon" /></motion.div>
          <motion.div animate={{ y: [0, -14, 0] }} transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }} className="drop-shadow-[0_0_40px_rgba(3,250,219,.4)]"><Logo size={190} animate /></motion.div>
          {CHIPS.map(({ icon: Icon, text, at }, i) => (
            <motion.div key={text} className={`absolute ${at}`} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1, y: [0, i % 2 ? 9 : -9, 0] }} transition={{ delay: 1 + i * 0.2, y: { repeat: Infinity, duration: 4 + i } }}>
              <span className="cut-sm flex items-center gap-2 border border-line bg-panel px-3 py-2 text-xs"><Icon className="size-4 text-neon" />{text}</span>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
      <motion.div aria-hidden animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.6 }} className="absolute inset-x-0 bottom-3 hidden justify-center text-neon md:flex"><ChevronDown /></motion.div>
    </section>
  );
}
