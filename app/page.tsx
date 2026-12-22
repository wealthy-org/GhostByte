"use client";
import { ArrowRight, Check, EyeOff, FileSearch, KeyRound, MousePointerClick } from "lucide-react";
import { motion, useScroll, useSpring } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { STACK, RobinhoodLogo } from "@/components/brands";
import { HexField } from "@/components/hex-field";
import { Logo, Wordmark } from "@/components/logo";
import { MODULES } from "@/components/modules";
import { Button, Counter, Panel, Reveal } from "@/components/ui";

const STEPS = ["Connect wallet", "Describe token", "Validate", "Simulate", "Security review", "You sign"];
const WORDS = ["Launch", "Analyze", "Simulate", "Monitor"];

export default function Home() {
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  const [word, setWord] = useState(0);
  const [step, setStep] = useState(0);
  useEffect(() => {
    const a = setInterval(() => setWord((v) => (v + 1) % WORDS.length), 2200);
    const b = setInterval(() => setStep((v) => (v + 1) % STEPS.length), 1500);
    return () => { clearInterval(a); clearInterval(b); };
  }, []);

  return (
    <div>
      <motion.div style={{ scaleX: bar }} className="fixed inset-x-0 top-0 z-40 h-0.5 origin-left bg-neon" />
      <nav className="sticky top-0 z-30 border-b border-line/60 bg-ink/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link href="/"><Wordmark /></Link>
          <div className="hidden gap-7 text-sm text-mute md:flex">
            {[["Modules", "#modules"], ["How it works", "#flow"], ["Security", "#security"]].map(([l, h]) => <a key={h} href={h} className="transition hover:text-neon">{l}</a>)}
          </div>
          <Button href="/app">Open app<ArrowRight className="size-4" /></Button>
        </div>
      </nav>

      <section className="relative overflow-hidden">
        <div className="grid-bg absolute inset-0" />
        <HexField />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-[1.25fr_1fr] md:py-28">
          <div>
            <Reveal><span className="inline-flex items-center gap-2 border border-line bg-panel/70 px-3 py-1.5 text-xs"><RobinhoodLogo size={18} />Robinhood Chain Testnet<span className="ml-1 size-2 animate-pulse rounded-full bg-neon" /></span></Reveal>
            <h1 className="mt-6 text-4xl leading-[1.05] font-bold sm:text-6xl">
              <span className="block h-[1.1em] overflow-hidden text-neon"><motion.span key={word} className="block" initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 160, damping: 20 }}>{WORDS[word]}</motion.span></span>
              tokens with the risks in plain sight.
            </h1>
            <Reveal delay={0.15}><p className="mt-5 max-w-xl text-mute">A non-custodial launchpad and token intelligence toolkit. Configure a fixed-supply ERC-20, check any contract against transparent rules, and sign every transaction yourself.</p></Reveal>
            <Reveal delay={0.25} className="mt-8 flex flex-wrap gap-3"><Button href="/app/launch">Launch a token<ArrowRight className="size-4" /></Button><Button href="/app/scanner" variant="ghost"><FileSearch className="size-4" />Scan a contract</Button></Reveal>
          </div>
          <div className="relative mx-auto grid size-72 place-items-center sm:size-96">
            {[0, 1, 2].map((i) => <motion.div key={i} className="hex absolute inset-0 border border-neon/30 bg-neon/[.04]" animate={{ scale: [0.65, 1.05], opacity: [0.9, 0] }} transition={{ repeat: Infinity, duration: 3.6, delay: i * 1.2, ease: "easeOut" }} />)}
            <motion.div animate={{ y: [0, -14, 0] }} transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }} className="drop-shadow-[0_0_40px_rgba(3,250,219,.35)]"><Logo size={210} animate /></motion.div>
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-y border-line bg-panel/50 py-5">
        <div className="marquee flex w-max">
          {[...STACK, ...STACK, ...STACK, ...STACK].map((s, i) => <span key={i} aria-hidden={i >= STACK.length} className="mx-8 flex items-center gap-3 whitespace-nowrap font-display text-mute">{s.logo}{s.name}</span>)}
        </div>
      </div>

      <main className="mx-auto max-w-6xl space-y-24 px-5 py-20">
        <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
          {[[13, "", "Scanner rules"], [100, "%", "Fixed supply"], [0, "", "Keys stored"], [46630, "", "Testnet chain ID"]].map(([n, s, l]) => <Reveal key={String(l)}><div className="font-display text-4xl font-bold text-neon"><Counter to={Number(n)} suffix={String(s)} /></div><div className="mt-1 text-sm text-mute">{l}</div></Reveal>)}
        </div>

        <section id="modules" className="scroll-mt-20">
          <Reveal><h2 className="text-3xl font-bold">One toolkit, from idea to monitoring</h2></Reveal>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.slice(1, 10).map(({ href, label, icon: Icon, text }, i) => (
              <Reveal key={href} delay={(i % 3) * 0.08}>
                <Link href={href} className="group block h-full">
                  <Panel className="h-full transition-transform group-hover:-translate-y-1.5">
                    <Icon className="size-7 text-neon transition-transform duration-500 group-hover:scale-110 group-hover:rotate-[12deg]" />
                    <h3 className="mt-4 flex items-center gap-2 text-lg font-bold">{label}<ArrowRight className="size-4 -translate-x-2 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" /></h3>
                    <p className="mt-1 text-sm text-mute">{text}</p>
                  </Panel>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="flow" className="scroll-mt-20">
          <Reveal><h2 className="text-3xl font-bold">You stay in control at every step</h2></Reveal>
          <ol className="mt-10 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {STEPS.map((s, i) => (
              <li key={s} className="relative text-center">
                <motion.span animate={{ scale: step === i ? 1.18 : 1 }} className={`hex mx-auto grid size-14 place-items-center font-display font-bold transition-colors duration-500 ${i <= step ? "bg-neon text-ink" : "bg-line text-mute"}`}>{i < step ? <Check className="size-5" /> : i + 1}</motion.span>
                <p className="mt-3 text-sm">{s}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="security" className="grid scroll-mt-20 gap-4 md:grid-cols-3">
          {[[KeyRound, "Non-custodial", "Your wallet signs. No private keys or seed phrases are requested."], [EyeOff, "No invented data", "Missing information is shown as unavailable, never guessed."], [MousePointerClick, "Not an audit", "Scores highlight signals. They do not certify safety or predict returns."]].map(([I, t, d], i) => {
            const Icon = I as typeof KeyRound;
            return <Reveal key={String(t)} delay={i * 0.1}><Panel className="h-full"><Icon className="size-6 text-neon" /><h3 className="mt-3 font-bold">{String(t)}</h3><p className="mt-1 text-sm text-mute">{String(d)}</p></Panel></Reveal>;
          })}
        </section>
      </main>
      <footer className="border-t border-line px-5 py-8 text-center text-xs text-mute">GHOSTBYTE V2 pre-launch build. Testnet only. Nothing here is financial advice.</footer>
    </div>
  );
}
