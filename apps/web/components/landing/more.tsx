"use client";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Rocket, ScanSearch } from "lucide-react";
import { useState } from "react";
import { Button } from "@ghostbyte/ui/ui";

const CLAIMS = [
  ["This token is safe.", "Here is what the code allows, and what we could not check."],
  ["The price will go up.", "No price, volume or return predictions."],
  ["Liquidity looks healthy.", "Pool balances and 24 hour volume are shown, with no health verdict."],
  ["Airdrop guaranteed.", "XP has no financial value and promises nothing."],
];

/** Claims other launch sites make, struck through as they scroll into view. */
export function Honest() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-28">
      <h2 className="text-4xl font-bold sm:text-6xl">What we will <span className="text-neon">not</span> tell you.</h2>
      <ul className="mt-12 space-y-10">
        {CLAIMS.map(([no, yes], i) => (
          <li key={no} className={`max-w-3xl ${i % 2 ? "md:ml-auto md:text-right" : ""}`}>
            <p className="relative inline-block font-display text-2xl font-bold text-mute sm:text-4xl">
              {no}
              <motion.span aria-hidden initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: "0px 0px -25% 0px" }} transition={{ duration: 0.6, delay: 0.2 }} className="absolute top-1/2 -right-1 -left-1 h-1 origin-left -rotate-1 bg-neon" />
            </p>
            <motion.p initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -20% 0px" }} transition={{ delay: 0.6 }} className="mt-2 text-lg">{yes}</motion.p>
          </li>
        ))}
      </ul>
    </section>
  );
}

const FAQ = [
  ["Does GHOSTBYTE hold my funds or keys?", "No. Transactions are signed in your wallet. The app never asks for your private key or recovery words."],
  ["Is it on mainnet?", "Yes. GHOSTBYTE runs on Robinhood Chain mainnet, where tokens are bought and sold with real ETH. The contracts have not had a professional audit."],
  ["What does the risk score mean?", "It adds up points for each warning sign found. Higher means more warning signs. A low score is not a promise of safety."],
  ["Is there an AI model inside?", "It can draft token fields and explain reports, and simple built-in logic takes over if it is unavailable. It never decides the risk score: that comes from fixed checks."],
  ["What can I launch?", "A token with a fixed total supply, no owner and no transfer fee. You can also lock it, or set up staking and community voting for it. None of this has had a professional audit yet."],
];

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-5 py-24 md:grid-cols-[1fr_1.6fr]">
      <h2 className="text-4xl font-bold sm:text-5xl md:sticky md:top-28 md:self-start">Straight answers.</h2>
      <div>
        {FAQ.map(([q, a], i) => (
          <div key={q} className="border-b border-line">
            <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="group flex w-full items-center justify-between gap-4 py-5 text-left font-display text-lg font-bold hover:text-neon">{q}<Plus className={`size-5 shrink-0 text-neon transition-transform duration-300 ${open === i ? "rotate-[135deg]" : "group-hover:rotate-90"}`} /></button>
            <AnimatePresence initial={false}>{open === i && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><p className="pb-5 text-mute">{a}</p></motion.div>}</AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CallToAction() {
  return (
    <section className="relative overflow-hidden bg-neon text-ink">
      <motion.div aria-hidden className="hex absolute -top-40 -right-32 size-[30rem] border-ink bg-ink/10" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 40, ease: "linear" }} />
      <motion.div aria-hidden className="hex absolute -bottom-52 left-1/3 size-[26rem] bg-ink/10" animate={{ rotate: -360 }} transition={{ repeat: Infinity, duration: 55, ease: "linear" }} />
      <div className="relative mx-auto max-w-6xl px-5 py-24">
        <h2 className="max-w-3xl text-5xl leading-none font-bold uppercase sm:text-7xl">Turn the lights on before you sign.</h2>
        <div className="mt-9 flex flex-wrap gap-3">
          <Button href="/app/scanner" className="!bg-ink !text-white"><ScanSearch className="size-4" />Scan a contract</Button>
          <Button href="/app/launch" className="!bg-white !text-ink"><Rocket className="size-4" />Launch a token</Button>
        </div>
      </div>
    </section>
  );
}
