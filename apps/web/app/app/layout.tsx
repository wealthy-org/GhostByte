"use client";
import { AnimatePresence, motion } from "motion/react";
import { BookText, Droplets, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { RobinhoodLogo } from "@/components/brands";
import { Wordmark } from "@ghostbyte/ui/logo";
import { MODULES } from "@/components/modules";
import { WalletButton, useWallet } from "@/components/wallet";
import { FAUCET } from "@ghostbyte/shared/chain";

function Nav({ id, onClick }: { id: string; onClick?: () => void }) {
  const path = usePathname();
  return (
    <nav className="space-y-0.5">
      {MODULES.map(({ href, label, icon: Icon }) => {
        const on = path === href;
        return (
          <Link key={href} href={href} onClick={onClick} aria-current={on ? "page" : undefined} className={`group relative flex items-center gap-3 px-3 py-2.5 text-sm transition-colors ${on ? "text-ink" : "text-mute hover:text-white"}`}>
            {on && <motion.span layoutId={id} className="cut-sm absolute inset-0 bg-neon" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
            <Icon className="relative size-4 transition-transform group-hover:scale-125" /><span className="relative font-medium">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [menu, setMenu] = useState(false);
  const { wrongChain, switchChain } = useWallet();
  return (
    <div className="min-h-screen lg:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col overflow-y-auto border-r border-line bg-panel/60 p-3 backdrop-blur-md lg:flex">
        <Link href="/" className="mb-6 px-2 pt-2"><Wordmark /></Link>
        <Nav id="nav-desktop" />
        <Link href="/docs" className="mt-auto mb-2 flex items-center gap-2 border border-line p-3 text-xs text-mute transition hover:border-neon hover:text-white"><BookText className="size-4 text-neon" />Documentation</Link>
        <a href={FAUCET} target="_blank" rel="noreferrer" className="flex items-center gap-2 border border-line p-3 text-xs text-mute transition hover:border-neon hover:text-white"><Droplets className="size-4 text-neon" />Get testnet ETH</a>
      </aside>
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-ink/80 px-4 py-3 backdrop-blur-md">
        <button className="lg:hidden" aria-label="Open menu" onClick={() => setMenu(true)}><Menu /></button>
        <span className="flex items-center gap-2 border border-amber-300/40 px-2.5 py-1.5 text-xs text-amber-200"><RobinhoodLogo size={16} /><span className="hidden sm:inline">Robinhood Chain</span> Testnet</span>
        <div className="ml-auto"><WalletButton /></div>
      </header>
      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-40 bg-black/70 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenu(false)}>
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: "spring", damping: 30, stiffness: 300 }} className="h-full w-64 overflow-y-auto bg-panel p-3" onClick={(e) => e.stopPropagation()}>
              <div className="mb-5 flex justify-between p-2"><Wordmark size={24} /><button aria-label="Close menu" onClick={() => setMenu(false)}><X /></button></div>
              <Nav id="nav-mobile" onClick={() => setMenu(false)} />
              <Link href="/docs" className="flex items-center gap-3 px-3 py-2.5 text-sm text-mute"><BookText className="size-4" />Documentation</Link>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
      {wrongChain && <button onClick={switchChain} className="w-full bg-amber-300 py-2 text-sm font-semibold text-ink">Your wallet is on the wrong network. Switch to Robinhood Chain Testnet.</button>}
      <main className="mx-auto max-w-5xl p-4 pb-20 sm:p-8">{children}</main>
    </div>
  );
}
