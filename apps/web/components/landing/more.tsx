"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, EyeOff, KeyRound, MousePointerClick, Plus, Scale } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "@ghostbyte/ui/logo";
import { MODULES } from "@/components/modules";
import { Button, Panel, Reveal } from "@ghostbyte/ui/ui";
import { runRules } from "@ghostbyte/scanner/rules";

const RULES = runRules({ bytecode: "0x", implementation: null, proxyKind: null, owner: null, paused: null, erc20: { name: null, symbol: null, decimals: null, totalSupply: null } }).findings;
const tone = { high: "bg-rose-400", medium: "bg-amber-300", low: "bg-sky-300", info: "bg-mute" };

export function Rules() {
  return (
    <section className="border-y border-line bg-panel/40 px-5 py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="max-w-2xl"><h2 className="text-3xl font-bold sm:text-4xl">{RULES.length} rules, all in the open</h2><p className="mt-3 text-mute">No black box. Every check in the score is listed here with its severity.</p></Reveal>
        <ul className="mt-10 flex flex-wrap gap-3">
          {RULES.map((r, i) => (
            <motion.li key={r.id} initial={{ opacity: 0, scale: 0.7 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} whileHover={{ y: -5 }} className="cut-sm flex items-center gap-2.5 bg-line px-4 py-3 text-sm">
              <span className={`hex size-3 ${tone[r.severity]}`} />{r.title}
            </motion.li>
          ))}
        </ul>
        <p className="mt-5 flex flex-wrap gap-5 text-xs text-mute">{(["high", "medium"] as const).map((s) => <span key={s} className="flex items-center gap-2 capitalize"><span className={`hex size-3 ${tone[s]}`} />{s} severity</span>)}<span className="flex items-center gap-2"><span className="hex size-3 bg-sky-300" />Low severity</span></p>
        <Button href="/app/shield" className="mt-8">Explore the rule catalogue<ArrowRight className="size-4" /></Button>
      </div>
    </section>
  );
}

export function Community() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-24">
      <Reveal><h2 className="text-3xl font-bold sm:text-4xl">Learn, earn XP and grow</h2><p className="mt-3 max-w-2xl text-mute">Optional tools around the core. Progress stays in your browser, and XP has no financial value.</p></Reveal>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {MODULES.slice(7).map(({ href, label, icon: Icon, text }, i) => (
          <Reveal key={href} delay={i * 0.1}>
            <Link href={href} className="group block h-full"><Panel className="h-full transition-transform group-hover:-translate-y-2">
              <Icon className="size-8 text-neon transition-transform duration-500 group-hover:rotate-[14deg] group-hover:scale-110" /><h3 className="mt-5 text-lg font-bold">{label}</h3><p className="mt-1 text-sm text-mute">{text}</p>
              <ArrowRight className="mt-4 size-4 text-neon transition-transform group-hover:translate-x-2" />
            </Panel></Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const PRINCIPLES = [
  [KeyRound, "Non-custodial", "Your wallet signs. No private key or seed phrase is ever requested."],
  [EyeOff, "No invented data", "If something cannot be read, the report says it is unavailable."],
  [Scale, "Explainable scores", "Each point traces back to a rule, its evidence and its limitation."],
  [MousePointerClick, "Not an audit", "A score does not certify safety or predict returns."],
] as const;

export function Security() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-24">
      <Reveal className="text-center"><h2 className="text-3xl font-bold sm:text-4xl">Security first, stated plainly</h2></Reveal>
      <div className="mt-12 grid gap-4 md:grid-cols-2">{PRINCIPLES.map(([Icon, title, text], i) => (
        <Reveal key={title} delay={(i % 2) * 0.12}><Panel className="flex h-full gap-4 p-6"><span className="hex grid size-14 shrink-0 place-items-center bg-line text-neon"><Icon className="size-6" /></span><div><h3 className="text-lg font-bold">{title}</h3><p className="mt-1 text-sm text-mute">{text}</p></div></Panel></Reveal>
      ))}</div>
    </section>
  );
}

const ROADMAP = [
  ["Foundation", "Available", "Chain setup, wallet connection and tests."],
  ["Launch MVP", "In testing", "Fixed-supply wizard and factory on testnet."],
  ["Intelligence", "Available", "Scanner, Shield and rule-based reports."],
  ["Simulation", "Available", "Tokenomics preview and gas estimates."],
  ["Discovery", "Partial", "Radar and in-app alerts. Persistent indexer to come."],
  ["Community", "Partial", "Missions, Ghost ID and Academy, stored locally."],
  ["Expansion", "Planned", "Audited contract blocks and integrations."],
  ["Mainnet readiness", "Planned", "Independent audit, monitoring and incident response."],
];

export function Roadmap() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-24">
      <Reveal><h2 className="text-3xl font-bold sm:text-4xl">Roadmap</h2><p className="mt-3 text-mute">Progress depends on testing results. No launch dates are promised.</p></Reveal>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{ROADMAP.map(([name, state, text], i) => (
        <Reveal key={name} delay={(i % 4) * 0.08}>
          <Panel className="h-full">
            <p className="flex items-center justify-between font-mono text-xs"><span className="text-mute">Stage {i}</span><span className={state === "Planned" ? "text-mute" : state === "Available" ? "text-neon" : "text-amber-200"}>{state}</span></p>
            <h3 className="mt-3 font-bold">{name}</h3><p className="mt-1 text-sm text-mute">{text}</p>
            <div className="mt-4 h-1 bg-line"><motion.div className={`h-full ${state === "Available" ? "bg-neon" : "bg-amber-300"}`} initial={{ width: 0 }} whileInView={{ width: state === "Available" ? "100%" : state === "Planned" ? "0%" : "55%" }} viewport={{ once: true }} transition={{ duration: 1.1, delay: 0.2 }} /></div>
          </Panel>
        </Reveal>
      ))}</div>
    </section>
  );
}

const FAQ = [
  ["Does GHOSTBYTE hold my funds or keys?", "No. It is non-custodial. Every transaction is signed inside your own wallet."],
  ["Is this running on mainnet?", "No. This pre-launch build works on Robinhood Chain Testnet only, and testnet tokens have no real value."],
  ["Does a low score mean a token is safe?", "No. It only means few of the checked signals were found. Market risk and unreviewed logic remain."],
  ["Is an AI model making the decisions?", "No. The score comes from fixed rules. The assistant and summaries are currently rule and template based."],
  ["What do I need to launch a token?", "An EVM wallet, the testnet network added to it, and a small amount of test ETH for gas."],
];

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="mx-auto max-w-3xl px-5 py-24">
      <Reveal className="text-center"><h2 className="text-3xl font-bold sm:text-4xl">Common questions</h2></Reveal>
      <div className="mt-10 space-y-3">{FAQ.map(([q, a], i) => (
        <div key={q} className={`border bg-panel transition-colors ${open === i ? "border-neon/60" : "border-line"}`}>
          <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-4 p-4 text-left font-medium">{q}<motion.span animate={{ rotate: open === i ? 45 : 0 }}><Plus className="size-5 shrink-0 text-neon" /></motion.span></button>
          <AnimatePresence initial={false}>{open === i && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><p className="px-4 pb-4 text-sm text-mute">{a}</p></motion.div>}</AnimatePresence>
        </div>
      ))}</div>
    </section>
  );
}

export function CallToAction() {
  return (
    <section className="px-5 py-20">
      <Reveal className="mx-auto max-w-6xl">
        <div className="cut relative overflow-hidden bg-panel px-6 py-20 text-center">
          <div className="grid-bg absolute inset-0" />
          <div className="relative">
            <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 6 }} className="mx-auto w-fit"><Logo size={70} /></motion.div>
            <h2 className="mt-6 text-3xl font-bold sm:text-4xl">Ready to see it on testnet?</h2>
            <p className="mx-auto mt-3 max-w-lg text-mute">Start with a scan, or draft your first token in under a minute.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3"><Button href="/app">Open the dashboard<ArrowRight className="size-4" /></Button><Button href="/app/launch" variant="ghost">Launch a token</Button></div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
