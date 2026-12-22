"use client";
import { motion, useScroll } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";

type Item = { slug: string; title: string };

export function DocsShell({ docs, active, sections, children }: { docs: Item[]; active: string; sections: { id: string; title: string }[]; children: React.ReactNode }) {
  const { scrollYProgress } = useScroll();
  const i = docs.findIndex((d) => d.slug === active);
  const prev = docs[i - 1];
  const next = docs[i + 1];
  return (
    <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-5 py-8 lg:grid-cols-[13rem_minmax(0,1fr)_12rem]">
      <motion.div style={{ scaleX: scrollYProgress }} className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-neon" />
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <nav aria-label="Documentation" className="flex gap-1 overflow-x-auto lg:flex-col">
          {docs.map((d) => (
            <Link key={d.slug} href={`/docs/${d.slug}`} aria-current={d.slug === active ? "page" : undefined} className={`relative shrink-0 px-3 py-2 text-sm ${d.slug === active ? "text-ink" : "text-mute hover:text-white"}`}>
              {d.slug === active && <motion.span layoutId="doc-pill" className="cut-sm absolute inset-0 bg-neon" />}
              <span className="relative font-medium">{d.title}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <motion.article key={active} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="min-w-0">
        <div className="panel cut p-6 sm:p-9">{children}</div>
        <div className="mt-4 flex justify-between gap-3 text-sm">
          {prev ? <Link href={`/docs/${prev.slug}`} className="group flex items-center gap-2 text-mute hover:text-neon"><ArrowLeft className="size-4 transition group-hover:-translate-x-1" />{prev.title}</Link> : <span />}
          {next && <Link href={`/docs/${next.slug}`} className="group flex items-center gap-2 text-mute hover:text-neon">{next.title}<ArrowRight className="size-4 transition group-hover:translate-x-1" /></Link>}
        </div>
      </motion.article>
      <aside className="hidden self-start lg:sticky lg:top-24 lg:block">
        <p className="mb-3 font-display text-sm font-bold">On this page</p>
        <ul className="space-y-2 border-l border-line">{sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="-ml-px block border-l border-transparent pl-3 text-xs text-mute transition hover:border-neon hover:text-neon">{s.title}</a></li>)}</ul>
      </aside>
    </div>
  );
}
