"use client";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { MODULES } from "@/components/modules";
import { Decode } from "@ghostbyte/ui/decode";

/** Every module as one large index. On desktop a hex badge trails the pointer. */
export function ModuleIndex() {
  const [hover, setHover] = useState<number | null>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 26 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 26 });
  const items = MODULES.slice(1);
  const Icon = hover === null ? null : items[hover].icon;

  return (
    <section className="relative border-y border-line bg-ink/70 py-24" onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); x.set(e.clientX - r.left); y.set(e.clientY - r.top); }}>
      <div className="mx-auto max-w-6xl px-5">
        <h2 className="text-4xl font-bold sm:text-6xl"><Decode text="Ten tools." /> <span className="text-mute">One rule: show the evidence.</span></h2>
        <ul className="mt-12" onPointerLeave={() => setHover(null)}>
          {items.map((m, i) => (
            <motion.li key={m.href} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-30px" }}>
              <Link href={m.href} onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} className="group relative flex items-center gap-4 overflow-hidden border-t border-line py-5 sm:py-6">
                <span aria-hidden className="absolute inset-0 origin-left scale-x-0 bg-neon transition-transform duration-500 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100" />
                <m.icon className="relative size-6 shrink-0 text-neon transition-colors group-hover:text-ink sm:hidden" />
                <span className="relative min-w-0 flex-1 md:flex md:items-baseline md:justify-between md:gap-6">
                  <span className="block font-display text-2xl font-bold uppercase transition-all duration-500 group-hover:translate-x-4 group-hover:text-ink sm:text-5xl">{m.label}</span>
                  <span className="block text-sm text-mute transition-colors group-hover:text-ink md:max-w-xs md:text-right">{m.text}</span>
                </span>
                <ArrowUpRight className="relative mr-1 size-6 shrink-0 text-mute transition-all duration-500 group-hover:rotate-45 group-hover:text-ink sm:size-9" />
              </Link>
            </motion.li>
          ))}
        </ul>
      </div>
      <AnimatePresence>
        {Icon && (
          <motion.div aria-hidden style={{ x, y }} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} className="pointer-events-none absolute top-0 left-0 hidden lg:block">
            <span className="hex grid size-28 -translate-x-1/2 -translate-y-1/2 place-items-center bg-ink text-neon shadow-2xl"><motion.span key={hover} initial={{ scale: 0.3, rotate: 60 }} animate={{ scale: 1, rotate: 0 }}><Icon className="size-11" /></motion.span></span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
