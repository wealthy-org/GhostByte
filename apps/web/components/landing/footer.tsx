"use client";
import { motion } from "motion/react";
import { ArrowUp, ExternalLink } from "lucide-react";
import Link from "next/link";
import { RobinhoodLogo } from "@/components/brands";
import { Wordmark } from "@ghostbyte/ui/logo";
import { MODULES } from "@/components/modules";
import { EXPLORER } from "@ghostbyte/shared/chain";

const COLUMNS = [
  { title: "Build", items: MODULES.filter((m) => ["Launch", "Simulator", "Blocks"].includes(m.label)) },
  { title: "Protect", items: MODULES.filter((m) => ["AI Scanner", "Shield", "Radar", "Alerts"].includes(m.label)) },
  { title: "Community", items: MODULES.filter((m) => ["Dashboard", "Missions", "Ghost ID", "Academy"].includes(m.label)) },
];
const RESOURCES = [["Documentation", "/docs"], ["Block explorer", EXPLORER], ["Chain documentation", "https://docs.robinhood.com/chain/"], ["Bridge ETH to Robinhood Chain", "https://docs.robinhood.com/chain/bridging"]];
const link = "inline-block text-sm text-mute transition hover:translate-x-1 hover:text-neon";

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-panel/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1.2fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-xs text-sm text-mute">Create tokens and check them for warning signs.</p>
          <p className="mt-4 inline-flex items-center gap-2 border border-line px-3 py-1.5 text-xs"><RobinhoodLogo size={16} />Robinhood Chain mainnet</p>
        </div>
        {COLUMNS.map((c) => <nav key={c.title} aria-label={c.title}><h3 className="mb-4 font-bold">{c.title}</h3><ul className="space-y-2.5">{c.items.map((m) => <li key={m.href}><Link href={m.href} className={link}>{m.label}</Link></li>)}</ul></nav>)}
        <nav aria-label="Resources"><h3 className="mb-4 font-bold">Resources</h3><ul className="space-y-2.5">{RESOURCES.map(([label, href]) => <li key={label}>{href.startsWith("/") ? <Link href={href} className={link}>{label}</Link> : <a href={href} target="_blank" rel="noreferrer" className={`${link} !inline-flex items-center gap-1.5`}>{label}<ExternalLink className="size-3" /></a>}</li>)}</ul></nav>
      </div>
      <div aria-hidden className="group relative select-none" onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`); }}>
        <motion.p initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9 }} className="outline-text pointer-events-none text-center font-display text-[15.5vw] leading-none font-bold">GHOSTBYTE</motion.p>
        <p className="pointer-events-none absolute inset-0 text-center font-display text-[15.5vw] leading-none font-bold text-neon opacity-0 transition-opacity [mask-image:radial-gradient(180px_circle_at_var(--x)_var(--y),#000,transparent)] group-hover:opacity-100">GHOSTBYTE</p>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-mute">
          <p>2026 GHOSTBYTE. Early version, not professionally audited. Nothing here is financial advice.</p>
          <p className="flex gap-4"><Link href="/privacy" className="hover:text-neon">Privacy</Link><Link href="/terms" className="hover:text-neon">Terms</Link></p>
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="group flex items-center gap-2 hover:text-neon">Back to top<ArrowUp className="size-4 transition-transform group-hover:-translate-y-1" /></button>
        </div>
      </div>
    </footer>
  );
}
