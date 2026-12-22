"use client";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { ArrowRight, BookText, ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Wordmark } from "@ghostbyte/ui/logo";
import { MODULES } from "@/components/modules";
import { Button } from "@ghostbyte/ui/ui";

const DOCS = { href: "/docs", label: "Docs", icon: BookText };
const MAIN = [...MODULES.slice(1, 6), DOCS];
const MORE = MODULES.slice(6);

export function Header() {
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  const [hover, setHover] = useState("");
  const [more, setMore] = useState(false);
  const [menu, setMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-ink/80 backdrop-blur-md" onKeyDown={(e) => { if (e.key === "Escape") { setMore(false); setMenu(false); } }}>
      <motion.div style={{ scaleX: bar }} className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-neon" />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/" aria-label="GHOSTBYTE home"><Wordmark /></Link>
        <nav aria-label="Features" className="hidden items-center lg:flex" onMouseLeave={() => setHover("")}>
          {MAIN.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onMouseEnter={() => { setHover(href); setMore(false); }} className={`relative flex items-center gap-1.5 px-2.5 py-2 text-sm transition-colors ${hover === href ? "text-ink" : "text-mute"}`}>
              {hover === href && <motion.span layoutId="head-pill" className="cut-sm absolute inset-0 bg-neon" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
              <Icon className="relative size-4" /><span className="relative font-medium">{label}</span>
            </Link>
          ))}
          <div className="relative" onMouseEnter={() => { setHover(""); setMore(true); }} onMouseLeave={() => setMore(false)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setMore(false); }}>
            <button aria-expanded={more} onClick={() => setMore(true)} className="flex items-center gap-1 px-3 py-2 text-sm text-mute hover:text-white">More<ChevronDown className={`size-4 transition-transform ${more ? "rotate-180" : ""}`} /></button>
            <AnimatePresence>
              {more && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="absolute right-0 top-full w-72 pt-3">
                  <div className="panel cut p-2">
                    {MORE.map(({ href, label, icon: Icon, text }) => (
                      <Link key={href} href={href} className="group flex gap-3 p-2.5 transition hover:bg-line/60">
                        <Icon className="mt-0.5 size-4 shrink-0 text-neon transition-transform group-hover:scale-125" />
                        <span><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-mute">{text}</span></span>
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>
        <div className="flex items-center gap-3">
          <Button href="/app" className="!hidden sm:!inline-flex">Open app<ArrowRight className="size-4" /></Button>
          <button className="lg:hidden" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        </div>
      </div>
      <AnimatePresence>
        {menu && (
          <motion.nav aria-label="Features" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden border-t border-line lg:hidden">
            <div className="grid max-h-[75vh] grid-cols-2 gap-1 overflow-y-auto p-3">
              {[...MODULES, DOCS].map(({ href, label, icon: Icon }, i) => (
                <motion.div key={href} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                  <Link href={href} onClick={() => setMenu(false)} className="flex items-center gap-2 border border-line p-3 text-sm"><Icon className="size-4 text-neon" />{label}</Link>
                </motion.div>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
