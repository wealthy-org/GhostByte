"use client";
import { motion } from "motion/react";
import { ArrowUp, ExternalLink } from "lucide-react";
import Link from "next/link";
import { RobinhoodLogo } from "@/components/brands";
import { Wordmark } from "@ghostbyte/ui/logo";
import { MODULES } from "@/components/modules";
import { EXPLORER, FAUCET } from "@ghostbyte/shared/chain";

const COLUMNS = [
  { title: "Build", items: MODULES.filter((m) => ["Launch", "Simulator", "Blocks"].includes(m.label)) },
  { title: "Protect", items: MODULES.filter((m) => ["AI Scanner", "Shield", "Radar", "Alerts"].includes(m.label)) },
  { title: "Community", items: MODULES.filter((m) => ["Dashboard", "Missions", "Ghost ID", "Academy"].includes(m.label)) },
];
const RESOURCES = [["Documentation", "/docs"], ["Testnet faucet", FAUCET], ["Block explorer", EXPLORER], ["Chain documentation", "https://docs.robinhood.com/chain/"]];
const link = "inline-block text-sm text-mute transition hover:translate-x-1 hover:text-neon";

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-panel/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1.2fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-xs text-sm text-mute">Non-custodial token launch and on-chain risk analysis.</p>
          <p className="mt-4 inline-flex items-center gap-2 border border-line px-3 py-1.5 text-xs"><RobinhoodLogo size={16} />Testnet only</p>
        </div>
        {COLUMNS.map((c) => <nav key={c.title} aria-label={c.title}><h3 className="mb-4 font-bold">{c.title}</h3><ul className="space-y-2.5">{c.items.map((m) => <li key={m.href}><Link href={m.href} className={link}>{m.label}</Link></li>)}</ul></nav>)}
        <nav aria-label="Resources"><h3 className="mb-4 font-bold">Resources</h3><ul className="space-y-2.5">{RESOURCES.map(([label, href]) => <li key={label}>{href.startsWith("/") ? <Link href={href} className={link}>{label}</Link> : <a href={href} target="_blank" rel="noreferrer" className={`${link} !inline-flex items-center gap-1.5`}>{label}<ExternalLink className="size-3" /></a>}</li>)}</ul></nav>
      </div>
      <motion.p aria-hidden initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9 }} className="bg-gradient-to-b from-neon/25 to-transparent bg-clip-text text-center font-display text-[13vw] leading-none font-bold tracking-wider text-transparent select-none xl:text-[10rem]">GHOSTBYTE</motion.p>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-mute">
          <p>2026 GHOSTBYTE. Pre-launch and unaudited. Nothing here is financial advice.</p>
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="group flex items-center gap-2 hover:text-neon">Back to top<ArrowUp className="size-4 transition-transform group-hover:-translate-y-1" /></button>
        </div>
      </div>
    </footer>
  );
}
